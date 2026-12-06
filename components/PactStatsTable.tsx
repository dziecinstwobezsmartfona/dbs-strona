"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { BreakdownRow } from "@/lib/stats";

interface PactStatsTableProps {
  /** Rows from getPactStats, already sorted */
  stats: BreakdownRow[];
  voivodship?: string | null;
  district?: string | null;
  county?: string | null;
}

/**
 * Pact statistics for one drill-down position (voivodships, districts, counties or schools).
 * Clicking a row opens the next level down.
 */
const PactStatsTable: React.FC<PactStatsTableProps> = ({ stats, voivodship, district, county }) => {
  const router = useRouter();

  // Polish voivodeship names mapping
  const voivodeshipNames: { [key: string]: string } = {
    "DOLNOŚLĄSKIE": "Dolnośląskie",
    "KUJAWSKO-POMORSKIE": "Kujawsko-Pomorskie",
    "LUBELSKIE": "Lubelskie",
    "LUBUSKIE": "Lubuskie",
    "ŁÓDZKIE": "Łódzkie",
    "MAŁOPOLSKIE": "Małopolskie",
    "MAZOWIECKIE": "Mazowieckie",
    "OPOLSKIE": "Opolskie",
    "PODKARPACKIE": "Podkarpackie",
    "PODLASKIE": "Podlaskie",
    "POMORSKIE": "Pomorskie",
    "ŚLĄSKIE": "Śląskie",
    "ŚWIĘTOKRZYSKIE": "Świętokrzyskie",
    "WARMiŃSKO-MAZURSKIE": "Warmińsko-Mazurskie",
    "WIELKOPOLSKIE": "Wielkopolskie",
    "ZACHODNIOPOMORSKIE": "Zachodniopomorskie",
  };

  const formatVoivodeshipName = (name: string): string => {
    return voivodeshipNames[name] || name;
  };

  const formatDistrictName = (name: string): string => {
    if (!name) return 'Brak danych';
    
    // Convert to lowercase and capitalize first letter of each word
    return name
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatCountyName = (name: string): string => {
    if (!name) return 'Brak danych';
    
    // Convert to lowercase and capitalize first letter of each word
    return name
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatNumber = (num: number): string => {
    return num.toLocaleString("pl-PL");
  };

  if (stats.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-xl font-menu">Brak dostępnych statystyk.</p>
      </div>
    );
  }

  const handleRowClick = (stat: BreakdownRow) => {
    // built from the current position only, so unrelated query parameters don't carry over
    const newParams = new URLSearchParams();
    if (voivodship) newParams.set('voivodship', voivodship);
    if (district) newParams.set('district', district);
    if (county) newParams.set('county', county);

    if (!voivodship) {
      // Clicking on voivodship row - drill down to district level
      newParams.set('voivodship', stat.schoolVoivodship || '');
      router.push(`/pakt-rodzicow-wyniki?${newParams.toString()}`);
    } else if (!district) {
      // Clicking on district row - drill down to county level
      newParams.set('district', stat.schoolDistrict || '');
      router.push(`/pakt-rodzicow-wyniki?${newParams.toString()}`);
    } else if (!county) {
      // Clicking on county row - drill down to school level
      newParams.set('county', stat.schoolCounty || '');
      router.push(`/pakt-rodzicow-wyniki?${newParams.toString()}`);
    }
    // No further drill-down if already at school level
  };

  // the grouped column is unique within one table (it is the group's _id)
  const groupedField = !voivodship ? 'schoolVoivodship' : !district ? 'schoolDistrict' : !county ? 'schoolCounty' : 'schoolName';
  const rowKey = (stat: BreakdownRow) => stat[groupedField] ?? '(brak)';

  const getTableTitle = () => {
    if (!voivodship) {
      return "Województwo";
    } else if (!district) {
      return "Powiat";
    } else if (!county) {
      return "Gmina";
    } else {
      return "Szkoła";
    }
  };

  return (
    <div className="w-full">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-transparent">
            <th className="py-4 px-4 text-lg lg:text-4xl font-title border-b-2 border-(--foreground) text-left">
              {getTableTitle()}
            </th>
            <th className="py-4 px-4 text-lg lg:text-4xl font-title border-b-2 border-(--foreground) text-right">
              Pakty
            </th>
          </tr>
        </thead>
        <tbody>
          {stats.map((stat, index) => (
            <tr
              key={rowKey(stat)}
              className={`${index % 2 === 0 ? "bg-transparent" : "bg-transparent"
                } hover:bg-(--foreground) hover:text-(--background) transition-colors cursor-pointer`}
              onClick={() => handleRowClick(stat)}
            >
              <td className="py-3 px-4 text-base lg:text-2xl font-sans font-bold border-b border-(--foreground) text-left">
                {voivodship 
                  ? (district 
                      ? (county 
                          ? (stat.schoolName || 'Brak danych') 
                          : formatCountyName(stat.schoolCounty || 'Brak danych')) 
                      : formatDistrictName(stat.schoolDistrict || 'Brak danych')) 
                  : formatVoivodeshipName(stat.schoolVoivodship || 'Brak danych')}
              </td>
              <td className="py-3 px-4 text-base lg:text-2xl font-menu font-bold border-b border-(--foreground) text-right">
                {formatNumber(stat.numberOfChildren)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PactStatsTable;
