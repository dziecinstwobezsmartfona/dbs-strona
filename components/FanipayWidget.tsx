'use client';

import { useEffect } from 'react';

const SCRIPT_ID = 'fanimani-widget-script'; // the widget looks up its own tag by this id
// what the script adds to <body>: the donation form, plus the floating banner and the "1%" top bar
// when those are switched on in the FaniMani panel
const ADDED_ELEMENTS = '#fanipay-root, #fm-widget-banner, #fm-one-p-root';
const BODY_CLASSES = [
  'fanimani-widget-fanipay-loaded',
  'fanimani-widget-fanipay-embedded-loaded',
  'fanimani-widget-floatbanner-loaded',
  'fanimani-widget-onep-loaded',
];

/**
 * Embeds the FaniMani donation form. The script has no init function: it renders once, when it runs,
 * into a `#fanipay-root` it appends to <body>, then moves the form into `#fanipay-widget`.
 * So it is inserted on every mount (the browser serves it from cache) and everything it added is removed on unmount;
 * next/script would run it only once per session, leaving the form empty after client-side navigation.
 */
export default function FanipayWidget({ scriptUrl }: { scriptUrl: string }) {
  useEffect(() => {
    const paddingTop = document.body.style.paddingTop; // the "1%" bar sets it
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = scriptUrl;
    script.async = true;
    // Inserted a tick later: in development React mounts, unmounts and remounts at once, and a script
    // that was already inserted still runs after removal, which would render the widget twice.
    const timer = setTimeout(() => document.body.appendChild(script));

    return () => {
      clearTimeout(timer);
      script.remove();
      document.querySelectorAll(ADDED_ELEMENTS).forEach((el) => el.remove());
      document.body.classList.remove(...BODY_CLASSES);
      document.body.style.paddingTop = paddingTop;
    };
  }, [scriptUrl]);

  return <div id="fanipay-widget" />;
}
