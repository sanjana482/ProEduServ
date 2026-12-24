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

let cachedRaw: { data: any; ts: number } | null = null;
let rawInflight: Promise<any> | null = null;
let cachedData: { cms: HomepageCmsData; dbStats: DbStats | null; contact: any; homeSeo: any; ts: number } | null = null;
let inflight: Promise<any> | null = null;
const CACHE_TTL_MS = 60000;

export async function fetchSiteConfigOnce(force = false): Promise<any> {
  if (!force && cachedRaw && Date.now() - cachedRaw.ts < CACHE_TTL_MS) {
    return cachedRaw.data;
  }
  if (!rawInflight || force) {
    rawInflight = fetch(`${API_URL}/site-config/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) cachedRaw = { data, ts: Date.now() };
        return data;
      })
      .catch(() => null)
      .finally(() => {
        rawInflight = null;
      });
  }
  return rawInflight;
}

export function invalidateHomepageCmsCache() {
  cachedRaw = null;
  rawInflight = null;
  cachedData = null;
  inflight = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("homepage-cms-updated"));
  }
}

export function useHomepageCms() {
  const [cms, setCms] = useState<HomepageCmsData>(() => cachedData?.cms || DEFAULT_HOMEPAGE_CMS);
  const [dbStats, setDbStats] = useState<DbStats | null>(() => cachedData?.dbStats || null);
  const [contact, setContact] = useState<any>(() => cachedData?.contact || {});
  const [homeSeo, setHomeSeo] = useState<any>(() => cachedData?.homeSeo || {});

  useEffect(() => {
    let active = true;
    const load = async (force = false) => {
      if (!force && cachedData && Date.now() - cachedData.ts < CACHE_TTL_MS) {
        if (active) {
          setCms(cachedData.cms);
          setDbStats(cachedData.dbStats);
          setContact(cachedData.contact);
          setHomeSeo(cachedData.homeSeo);
        }
        return;
      }
      if (!inflight || force) {
        inflight = fetchSiteConfigOnce(force);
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
        ts: Date.now(),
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
    const onRefresh = () => load(true);
    window.addEventListener("homepage-cms-updated", onRefresh);
    return () => {
      active = false;
      window.removeEventListener("homepage-cms-updated", onRefresh);
    };
  }, []);

  return { cms, dbStats, contact, homeSeo };
}
