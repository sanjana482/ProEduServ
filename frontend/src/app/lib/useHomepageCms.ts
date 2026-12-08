"use client";

import { useEffect, useState } from "react";
import { API_URL } from "./api";
import { DEFAULT_HOMEPAGE_CMS, deepMergeCms, type HomepageCmsData } from "./homepageCms";

export interface DbStats {
  totalInstitutes: number;
  totalColleges: number;
  totalBoarding: number;
  totalStates: number;
  actualStates: number;
  totalCities: number;
  stateCounts: Record<string, number>;
  cityCounts?: Record<string, number>;
  boardingCityCounts?: Record<string, number>;
  collegeCityCounts?: Record<string, number>;
  examCounts?: Record<string, number>;
}

let cachedData: { cms: HomepageCmsData; dbStats: DbStats | null; contact: any; homeSeo: any } | null = null;
let inflight: Promise<any> | null = null;

export function invalidateHomepageCmsCache() {
  cachedData = null;
  inflight = null;
}

export function useHomepageCms() {
  const [cms, setCms] = useState<HomepageCmsData>(() => cachedData?.cms || DEFAULT_HOMEPAGE_CMS);
  const [dbStats, setDbStats] = useState<DbStats | null>(() => cachedData?.dbStats || null);
  const [contact, setContact] = useState<any>(() => cachedData?.contact || {});
  const [homeSeo, setHomeSeo] = useState<any>(() => cachedData?.homeSeo || {});

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (cachedData) {
        if (active) {
          setCms(cachedData.cms);
          setDbStats(cachedData.dbStats);
          setContact(cachedData.contact);
          setHomeSeo(cachedData.homeSeo);
        }
        return;
      }
      if (!inflight) {
        inflight = fetch(`${API_URL}/site-config/`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
      }
      const data = await inflight;
      inflight = null;
      if (!data) return;
      const merged = deepMergeCms(DEFAULT_HOMEPAGE_CMS, data.homepage_cms || {});
      const next = {
        cms: merged,
        dbStats: data.db_stats || null,
        contact: data.contact_settings || {},
        homeSeo: data.home_seo || {},
      };
      cachedData = next;
      if (active) {
        setCms(next.cms);
        setDbStats(next.dbStats);
        setContact(next.contact);
        setHomeSeo(next.homeSeo);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return { cms, dbStats, contact, homeSeo };
}
