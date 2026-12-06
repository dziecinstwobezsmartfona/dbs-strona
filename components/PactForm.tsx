'use client'; // Mark as client-side for interactivity

import { useEffect, useState } from 'react';
import type { Control, FieldError } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from '../lib/schemas/zod';
import { MAX_CHILDREN, NO_SCHOOL_ID, NO_SCHOOL_LABEL, emailField, numberOfChildrenField, GDPR_CONSENT_MESSAGE } from '../lib/schemas/pact';

// Define validation schema with Zod
const schema = z.object({
  firstName: z.string().min(1, 'Proszę podaj Imię'),
  lastName: z.string().min(1, 'Proszę podaj Nazwisko'),
  email: emailField,
  voivodship: z.string().min(1, 'Proszę podaj Województwo'),
  district: z.string().min(1, 'Proszę podaj Powiat'),
  county: z.string().min(1, 'Proszę podaj Gminę'),
  schoolId: z.string().min(1, 'Proszę podaj Szkołę'),
  numberOfChildren: numberOfChildrenField,
  gdpr_consent: z.boolean().refine((val) => val === true, GDPR_CONSENT_MESSAGE),
  newsletter_consent: z.boolean().optional(),
  website: z.string().optional(), // honeypot
});

type FormData = z.infer<typeof schema>;

interface SchoolOption {
  id: string;
  name: string;
  detail?: string;
}

type CascadeField = 'voivodship' | 'district' | 'county' | 'schoolId';

/** One level of the school cascade: picking a value clears the levels below it first. */
function CascadeSelect({
  name, control, onChoose, placeholder, loading, options, error, className = 'flex-1', extraOption,
}: {
  name: CascadeField;
  control: Control<FormData>;
  /** Clears the lower levels; called before the new value is set, so validation sees the cleared form. */
  onChoose?: () => void;
  placeholder: string;
  loading: boolean;
  options: { value: string; label: string }[];
  error?: FieldError;
  className?: string;
  /** An option shown before the loaded ones (the "no school yet" choice). */
  extraOption?: { value: string; label: string };
}) {
  return (
    <div>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <select
            {...field}
            onChange={(e) => {
              onChoose?.();
              field.onChange(e.target.value);
            }}
            className={`${className} bg-white border border-gray-300 rounded-3xl p-4`}
          >
            <option value="">{loading ? 'Ładowanie…' : placeholder}</option>
            {extraOption && <option value={extraOption.value}>{extraOption.label}</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {error && <p className="text-red-500 text-xs md:text-sm">{error.message}</p>}
    </div>
  );
}

interface RegistryResponse {
  voivodships?: string[];
  districts?: string[];
  counties?: string[];
  schools?: SchoolOption[];
}

// Loads the options for one level of the cascade from the server. `params === null` means "don't load".
function useRegistry(params: Record<string, string> | null) {
  const [state, setState] = useState<{ key: string; data?: RegistryResponse; error?: boolean }>({ key: '' });
  const key = params ? new URLSearchParams(params).toString() : '';

  useEffect(() => {
    if (!params) return;
    const controller = new AbortController();
    fetch(`/api/schools-registry?${key}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<RegistryResponse>;
      })
      .then((data) => setState({ key, data }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ key, error: true });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!params) return { data: undefined, loading: false, error: false };
  const current = state.key === key;
  return { data: current ? state.data : undefined, loading: !current, error: current && Boolean(state.error) };
}

export default function PactForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  const { register, handleSubmit, control, formState: { errors, isValid }, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      voivodship: '',
      district: '',
      county: '',
      schoolId: '',
      numberOfChildren: 1,
      gdpr_consent: false,
      newsletter_consent: false,
      website: '',
    },
  });

  // Watch the cascade: each level loads and appears once its parent is chosen
  const [watchedVoivodship, watchedDistrict, watchedCounty, watchedSchoolId] = useWatch({
    control,
    name: ['voivodship', 'district', 'county', 'schoolId'],
  });

  // Each level is fetched from the server only when its parent is chosen
  const voivodshipsQ = useRegistry({});
  const districtsQ = useRegistry(watchedVoivodship ? { voivodship: watchedVoivodship } : null);
  const countiesQ = useRegistry(watchedDistrict ? { voivodship: watchedVoivodship, district: watchedDistrict } : null);
  const schoolsQ = useRegistry(watchedCounty ? { voivodship: watchedVoivodship, district: watchedDistrict, county: watchedCounty } : null);

  const voivodships = voivodshipsQ.data?.voivodships ?? [];
  const districts = districtsQ.data?.districts ?? [];
  const counties = countiesQ.data?.counties ?? [];
  const schools = schoolsQ.data?.schools ?? [];
  const loadFailed = voivodshipsQ.error || districtsQ.error || countiesQ.error || schoolsQ.error;

  // Choosing a level clears the ones below it
  const clear = (...fields: CascadeField[]) => () => fields.forEach((f) => setValue(f, ''));
  const asOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

  // grey until the whole form passes the schema (mode: 'onChange' keeps isValid current)
  const isDisabled = !isValid;

  // Handle form submission
  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    setSubmitMessage('');
    try {
      const { firstName, lastName, email, schoolId, voivodship, district, county, numberOfChildren, gdpr_consent, newsletter_consent, website } = data;
      const response = await fetch('/api/pakty', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        // the server looks up the school name and region from schoolId
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          schoolId,
          voivodship,
          district,
          county,
          numberOfChildren,
          gdpr_consent,
          newsletter_consent,
          website,
        }),
      });
      const result = await response.json();
      if (response.ok) {
        router.push('/podpisz-pakt-dziekujemy');
      } else {
        setSubmitMessage(result.message || 'Błąd podczas podpisywania paktu');
      }
    } catch {
      setSubmitMessage('Błąd połączenia');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="relative w-full p-6 space-y-4">
      {/* Honeypot: invisible to people and assistive tech, bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Strona WWW</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      {/* Schools Selection */}
      <div className="space-y-2">

        <h3 className="text-sm md:text-lg font-semibold">1. Wybierz szkołę (lub gminę, jeśli żadne z Twoich dzieci jeszcze nie uczęszcza do szkoły)</h3>
        {loadFailed && <p className="text-red-500 text-xs md:text-sm">Nie udało się wczytać listy, odśwież stronę</p>}

        <div className="flex flex-col lg:flex-row gap-2">
          <CascadeSelect
            name="voivodship"
            control={control}
            onChoose={clear('district', 'county', 'schoolId')}
            placeholder="Wybierz Województwo"
            loading={voivodshipsQ.loading}
            options={asOptions(voivodships)}
            error={errors.voivodship}
          />
          {watchedVoivodship && (
            <CascadeSelect
              name="district"
              control={control}
              onChoose={clear('county', 'schoolId')}
              placeholder="Wybierz Powiat"
              loading={districtsQ.loading}
              options={asOptions(districts)}
              error={errors.district}
            />
          )}
          {watchedDistrict && (
            <CascadeSelect
              name="county"
              control={control}
              onChoose={clear('schoolId')}
              placeholder="Wybierz Gminę"
              loading={countiesQ.loading}
              options={asOptions(counties)}
              error={errors.county}
            />
          )}
        </div>

        {watchedCounty && (
          <CascadeSelect
            name="schoolId"
            control={control}
            placeholder="Wybierz Szkołę"
            loading={schoolsQ.loading}
            extraOption={{ value: NO_SCHOOL_ID, label: NO_SCHOOL_LABEL }}
            options={schools.map((s) => ({ value: s.id, label: s.detail ? `${s.name} — ${s.detail}` : s.name }))}
            error={errors.schoolId}
            className="block w-full"
          />
        )}

        {/* Number of Children (show if school selected) */}
        {watchedSchoolId && (
          <div>
            <label className="block text-xs md:text-sm font-medium mb-1">Liczba Twoich dzieci, dla których podpisujesz Pakt:</label>
            <Controller
              name="numberOfChildren"
              control={control}
              render={({ field }) => (
                <select
                  {...field}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  className="block bg-white border border-gray-300 rounded-3xl p-4"
                >
                  {Array.from({ length: MAX_CHILDREN }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      {num}
                    </option>
                  ))}
                </select>
              )}
            />
            {errors.numberOfChildren && <p className="text-red-500 text-xs md:text-sm">{errors.numberOfChildren.message}</p>}
          </div>
        )}

      </div>

      <h3 className="text-sm md:text-lg font-semibold mt-16">2. Podaj swoje imię, nazwisko oraz email</h3>

      {/* Name and Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <input id="firstName" {...register('firstName')} placeholder="Imię" className="block bg-white w-full border border-gray-300 rounded-3xl p-2" />
          {errors.firstName && <p className="text-red-500 text-xs md:text-sm">{errors.firstName.message}</p>}
        </div>
        <div>
          <input id="lastName" {...register('lastName')} placeholder="Nazwisko" className="block bg-white w-full border border-gray-300 rounded-3xl p-2" />
          {errors.lastName && <p className="text-red-500 text-xs md:text-sm">{errors.lastName.message}</p>}
        </div>
        <div className="md:col-span-2 lg:col-span-1">
          <input id="email" type="email" {...register('email')} placeholder="Email" className="block bg-white w-full border border-gray-300 rounded-3xl p-2" />
          {errors.email && <p className="text-red-500 text-xs md:text-sm">{errors.email.message}</p>}
        </div>
      </div>

      <h3 className="text-sm md:text-lg font-semibold mt-16">3. Wyraź zgodę na przetwarzanie danych</h3>

      {/* GDPR Consent */}
      <div className="flex items-center">
        <Controller
          name="gdpr_consent"
          control={control}
          render={({ field }) => (
            <input
              type="checkbox"
              checked={field.value}
              onChange={(e) => field.onChange(e.target.checked)}
              className="h-4 w-4 bg-white text-blue-600 border-gray-300 rounded"
            />
          )}
        />
        <label className="ml-2 text-xs md:text-sm text-gray-700">Wyrażam zgodę na przetwarzanie danych osobowych (zapoznaj się z <a href="#" onClick={(e) => { e.preventDefault(); window.open('/polityka-prywatnosci?popup=true', 'privacy', 'width=800,height=600,scrollbars=yes,toolbar=no,menubar=no,location=no,status=no'); }} className="underline">Polityką Prywatności</a>)</label>
      </div>
      {errors.gdpr_consent && <p className="text-red-500 text-xs md:text-sm">{errors.gdpr_consent.message}</p>}

      {/* Newsletter Consent */}
      <div className="flex items-center mt-2">
        <Controller
          name="newsletter_consent"
          control={control}
          render={({ field }) => (
            <input
              type="checkbox"
              checked={field.value}
              onChange={(e) => field.onChange(e.target.checked)}
              className="h-4 w-4 bg-white text-blue-600 border-gray-300 rounded"
            />
          )}
        />
        <label className="ml-2 text-xs md:text-sm text-gray-700">Zapisuję się na newsletter (zapoznaj się z <a href="#" onClick={(e) => { e.preventDefault(); window.open('/regulamin-newslettera?popup=true', 'terms', 'width=800,height=600,scrollbars=yes,toolbar=no,menubar=no,location=no,status=no'); }} className="underline">Regulaminem Newslettera</a>)</label>
      </div>

      <h3 className="text-sm md:text-lg font-semibold mt-16">4. Podpisz Pakt</h3>

      {/* Submit */}
      <button
        type="submit"
        disabled={isDisabled || isSubmitting}
        className={`w-full font-title text-lg md:text-xl bg-(--foreground) text-(--secondary-accent) px-4 py-2 rounded-3xl hover:opacity-80 transition-opacity ${isDisabled || isSubmitting ? 'bg-(--foreground) opacity-50 cursor-not-allowed' : ''}`}
      >
        {isSubmitting ? 'Podpisywanie...' : 'Podpisuję Pakt'}
      </button>
      {/* only errors reach here: a successful signing redirects to the thank-you page */}
      {submitMessage && <p className="text-sm md:text-lg mt-2 text-red-600">{submitMessage}</p>}
    </form>
  );
}
