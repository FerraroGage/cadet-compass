// Rank insignia pictures in public/img/ranks, by service and rank title. Sources and licenses: docs/audit/rank-insignia.md.
import type { Fact } from './bundle';

/** `cadet` is Marine Corps JROTC; the other cadet sets are named for their program. */
export type Service = 'cadet' | 'ajrotc' | 'njrotc' | 'afjrotc' | 'cgjrotc' | 'usmc' | 'navy' | 'army' | 'usaf' | 'ussf' | 'uscg';
/** [picture, short title, pay grade]. An empty picture means the rank wears no insignia. */
export type Rank = [string, string, string];

export const RANKS: Record<Service, { enlisted: Record<string, Rank>; officer: Record<string, Rank> }> = {
  cadet: {
    enlisted: {
      'Cadet Private': ['', '', ''], 'Cadet Private First Class': ['cadet-e2', '', ''], 'Cadet Lance Corporal': ['cadet-e3', '', ''],
      'Cadet Corporal': ['cadet-e4', '', ''], 'Cadet Sergeant': ['cadet-e5', '', ''], 'Cadet Staff Sergeant': ['cadet-e6', '', ''],
      'Cadet Gunnery Sergeant': ['cadet-e7', '', ''], 'Cadet First Sergeant': ['cadet-e8', '', ''], 'Cadet Sergeant Major': ['cadet-e9', '', ''],
    },
    officer: {
      'Cadet Second Lieutenant': ['cadet-o1', '', ''], 'Cadet First Lieutenant': ['cadet-o2', '', ''], 'Cadet Captain': ['cadet-o3', '', ''],
      'Cadet Major': ['cadet-o4', '', ''], 'Cadet Lieutenant Colonel': ['cadet-o5', '', ''], 'Cadet Colonel': ['cadet-o6', '', ''],
    },
  },
  usmc: {
    enlisted: {
      'Private': ['', 'Pvt', 'E-1'], 'Private First Class': ['usmc-e2', 'PFC', 'E-2'], 'Lance Corporal': ['usmc-e3', 'LCpl', 'E-3'],
      'Corporal': ['usmc-e4', 'Cpl', 'E-4'], 'Sergeant': ['usmc-e5', 'Sgt', 'E-5'], 'Staff Sergeant': ['usmc-e6', 'SSgt', 'E-6'],
      'Gunnery Sergeant': ['usmc-e7', 'GySgt', 'E-7'], 'Master Sergeant': ['usmc-e8-msgt', 'MSgt', 'E-8'], 'First Sergeant': ['usmc-e8-1stsgt', '1stSgt', 'E-8'],
      'Master Gunnery Sergeant': ['usmc-e9-mgysgt', 'MGySgt', 'E-9'], 'Sergeant Major': ['usmc-e9-sgtmaj', 'SgtMaj', 'E-9'],
      'Sergeant Major of the Marine Corps': ['usmc-e9-smmc', 'SgtMajMC', 'E-9'],
    },
    officer: {
      'Second Lieutenant': ['off-o1', '2ndLt', 'O-1'], 'First Lieutenant': ['off-o2', '1stLt', 'O-2'], 'Captain': ['off-o3', 'Capt', 'O-3'],
      'Major': ['off-o4', 'Maj', 'O-4'], 'Lieutenant Colonel': ['off-o5', 'LtCol', 'O-5'], 'Colonel': ['off-o6', 'Col', 'O-6'],
      'Brigadier General': ['off-o7', 'BGen', 'O-7'], 'Major General': ['off-o8', 'MajGen', 'O-8'],
      'Lieutenant General': ['off-o9', 'LtGen', 'O-9'], 'General': ['off-o10', 'Gen', 'O-10'],
    },
  },
  navy: {
    enlisted: {
      'Seaman Recruit': ['', 'SR', 'E-1'], 'Seaman Apprentice': ['navy-e2', 'SA', 'E-2'], 'Seaman': ['navy-e3', 'SN', 'E-3'],
      'Petty Officer Third Class': ['navy-e4', 'PO3', 'E-4'], 'Petty Officer Second Class': ['navy-e5', 'PO2', 'E-5'], 'Petty Officer First Class': ['navy-e6', 'PO1', 'E-6'],
      'Chief Petty Officer': ['navy-e7', 'CPO', 'E-7'], 'Senior Chief Petty Officer': ['navy-e8', 'SCPO', 'E-8'],
      'Master Chief Petty Officer': ['navy-e9', 'MCPO', 'E-9'], 'Master Chief Petty Officer of the Navy': ['navy-e9-mcpon', 'MCPON', 'E-9'],
    },
    officer: {
      'Ensign': ['navy-o1', 'ENS', 'O-1'], 'Lieutenant (Junior Grade)': ['navy-o2', 'LTJG', 'O-2'], 'Lieutenant': ['navy-o3', 'LT', 'O-3'],
      'Lieutenant Commander': ['navy-o4', 'LCDR', 'O-4'], 'Commander': ['navy-o5', 'CDR', 'O-5'], 'Captain': ['navy-o6', 'CAPT', 'O-6'],
      'Rear Admiral (Lower Half)': ['navy-o7', 'RDML', 'O-7'], 'Rear Admiral (Upper Half)': ['navy-o8', 'RADM', 'O-8'],
      'Vice Admiral': ['navy-o9', 'VADM', 'O-9'], 'Admiral': ['navy-o10', 'ADM', 'O-10'],
    },
  },
  ajrotc: {
    enlisted: {
      'Cadet Basic': ['', '', ''], 'Cadet Private': ['ajrotc-e1', '', ''], 'Cadet Private First Class': ['ajrotc-e2', '', ''], 'Cadet Corporal': ['ajrotc-e3', '', ''], 'Cadet Sergeant': ['ajrotc-e4', '', ''], 'Cadet Staff Sergeant': ['ajrotc-e5', '', ''], 'Cadet Sergeant First Class': ['ajrotc-e6', '', ''], 'Cadet Master Sergeant': ['ajrotc-e7', '', ''], 'Cadet First Sergeant': ['ajrotc-e8', '', ''], 'Cadet Staff Sergeant Major': ['ajrotc-e9-ssgm', '', ''], 'Cadet Sergeant Major': ['ajrotc-e9-sgm', '', ''],
    },
    officer: {
      'Cadet Second Lieutenant': ['cadet-o1', '', ''], 'Cadet First Lieutenant': ['cadet-o2', '', ''], 'Cadet Captain': ['cadet-o3', '', ''], 'Cadet Major': ['cadet-o4', '', ''], 'Cadet Lieutenant Colonel': ['cadet-o5', '', ''], 'Cadet Colonel': ['cadet-o6', '', ''],
    },
  },
  njrotc: {
    enlisted: {
      'Cadet Seaman Recruit': ['', '', ''], 'Cadet Seaman Apprentice': ['njrotc-e2', '', ''], 'Cadet Seaman': ['njrotc-e3', '', ''], 'Cadet Petty Officer Third Class': ['njrotc-e4', '', ''], 'Cadet Petty Officer Second Class': ['njrotc-e5', '', ''], 'Cadet Petty Officer First Class': ['njrotc-e6', '', ''], 'Cadet Chief Petty Officer': ['njrotc-e7', '', ''], 'Cadet Senior Chief Petty Officer': ['njrotc-e8', '', ''], 'Cadet Master Chief Petty Officer': ['njrotc-e9', '', ''],
    },
    officer: {
      'Cadet Ensign': ['njrotc-o1', '', ''], 'Cadet Lieutenant (Junior Grade)': ['njrotc-o2', '', ''], 'Cadet Lieutenant': ['njrotc-o3', '', ''], 'Cadet Lieutenant Commander': ['njrotc-o4', '', ''], 'Cadet Commander': ['njrotc-o5', '', ''], 'Cadet Captain': ['njrotc-o6', '', ''],
    },
  },
  afjrotc: {
    enlisted: {
      'Cadet Airman Basic': ['', '', ''], 'Cadet Airman': ['afjrotc-e2', '', ''], 'Cadet Airman First Class': ['afjrotc-e3', '', ''], 'Cadet Senior Airman': ['afjrotc-e4', '', ''], 'Cadet Staff Sergeant': ['afjrotc-e5', '', ''], 'Cadet Technical Sergeant': ['afjrotc-e6', '', ''], 'Cadet Master Sergeant': ['afjrotc-e7', '', ''], 'Cadet Senior Master Sergeant': ['afjrotc-e8', '', ''], 'Cadet Chief Master Sergeant': ['afjrotc-e9', '', ''],
    },
    officer: {
      'Cadet Second Lieutenant': ['afjrotc-o1', '', ''], 'Cadet First Lieutenant': ['afjrotc-o2', '', ''], 'Cadet Captain': ['afjrotc-o3', '', ''], 'Cadet Major': ['afjrotc-o4', '', ''], 'Cadet Lieutenant Colonel': ['afjrotc-o5', '', ''], 'Cadet Colonel': ['afjrotc-o6', '', ''],
    },
  },
  cgjrotc: {
    enlisted: {
      'Cadet Seaman Recruit': ['', '', ''], 'Cadet Seaman Apprentice': ['njrotc-e2', '', ''], 'Cadet Seaman': ['njrotc-e3', '', ''], 'Cadet Petty Officer Third Class': ['cgjrotc-e4', '', ''], 'Cadet Petty Officer Second Class': ['cgjrotc-e5', '', ''], 'Cadet Petty Officer First Class': ['cgjrotc-e6', '', ''], 'Cadet Chief Petty Officer': ['cgjrotc-e7', '', ''], 'Cadet Senior Chief Petty Officer': ['cgjrotc-e8', '', ''], 'Cadet Master Chief Petty Officer': ['cgjrotc-e9', '', ''],
    },
    officer: {
      'Cadet Ensign': ['njrotc-o1', '', ''], 'Cadet Lieutenant (Junior Grade)': ['njrotc-o2', '', ''], 'Cadet Lieutenant': ['njrotc-o3', '', ''], 'Cadet Lieutenant Commander': ['njrotc-o4', '', ''], 'Cadet Commander': ['njrotc-o5', '', ''], 'Cadet Captain': ['njrotc-o6', '', ''],
    },
  },
  army: {
    enlisted: {
      'Private': ['', '', 'E-1'], 'Private (PV2)': ['army-e2', 'PV2', 'E-2'], 'Private First Class': ['army-e3', 'PFC', 'E-3'], 'Specialist': ['army-e4-spc', 'SPC', 'E-4'], 'Corporal': ['army-e4-cpl', 'CPL', 'E-4'], 'Sergeant': ['army-e5', 'SGT', 'E-5'], 'Staff Sergeant': ['army-e6', 'SSG', 'E-6'], 'Sergeant First Class': ['army-e7', 'SFC', 'E-7'], 'Master Sergeant': ['army-e8-msg', 'MSG', 'E-8'], 'First Sergeant': ['army-e8-1sg', '1SG', 'E-8'], 'Sergeant Major': ['army-e9-sgm', 'SGM', 'E-9'], 'Command Sergeant Major': ['army-e9-csm', 'CSM', 'E-9'], 'Sergeant Major of the Army': ['army-e9-sma', 'SMA', 'E-9'],
    },
    officer: {
      'Second Lieutenant': ['off-o1', '2LT', 'O-1'], 'First Lieutenant': ['off-o2', '1LT', 'O-2'], 'Captain': ['off-o3', 'CPT', 'O-3'], 'Major': ['off-o4', 'MAJ', 'O-4'], 'Lieutenant Colonel': ['off-o5', 'LTC', 'O-5'], 'Colonel': ['off-o6', 'COL', 'O-6'], 'Brigadier General': ['off-o7', 'BG', 'O-7'], 'Major General': ['off-o8', 'MG', 'O-8'], 'Lieutenant General': ['off-o9', 'LTG', 'O-9'], 'General': ['off-o10', 'GEN', 'O-10'],
    },
  },
  usaf: {
    enlisted: {
      'Airman Basic': ['', '', 'E-1'], 'Airman': ['usaf-e2', 'Amn', 'E-2'], 'Airman First Class': ['usaf-e3', 'A1C', 'E-3'], 'Senior Airman': ['usaf-e4', 'SrA', 'E-4'], 'Staff Sergeant': ['usaf-e5', 'SSgt', 'E-5'], 'Technical Sergeant': ['usaf-e6', 'TSgt', 'E-6'], 'Master Sergeant': ['usaf-e7', 'MSgt', 'E-7'], 'Senior Master Sergeant': ['usaf-e8', 'SMSgt', 'E-8'], 'Chief Master Sergeant': ['usaf-e9', 'CMSgt', 'E-9'], 'Chief Master Sergeant of the Air Force': ['usaf-e9-cmsaf', 'CMSAF', 'E-9'],
    },
    officer: {
      'Second Lieutenant': ['off-o1', '2d Lt', 'O-1'], 'First Lieutenant': ['off-o2', '1st Lt', 'O-2'], 'Captain': ['off-o3', 'Capt', 'O-3'], 'Major': ['off-o4', 'Maj', 'O-4'], 'Lieutenant Colonel': ['off-o5', 'Lt Col', 'O-5'], 'Colonel': ['off-o6', 'Col', 'O-6'], 'Brigadier General': ['off-o7', 'Brig Gen', 'O-7'], 'Major General': ['off-o8', 'Maj Gen', 'O-8'], 'Lieutenant General': ['off-o9', 'Lt Gen', 'O-9'], 'General': ['off-o10', 'Gen', 'O-10'],
    },
  },
  ussf: {
    enlisted: {
      'Specialist 1': ['', 'Spc1', 'E-1'], 'Specialist 2': ['ussf-e2', 'Spc2', 'E-2'], 'Specialist 3': ['ussf-e3', 'Spc3', 'E-3'], 'Specialist 4': ['ussf-e4', 'Spc4', 'E-4'], 'Sergeant': ['ussf-e5', 'Sgt', 'E-5'], 'Technical Sergeant': ['ussf-e6', 'TSgt', 'E-6'], 'Master Sergeant': ['ussf-e7', 'MSgt', 'E-7'], 'Senior Master Sergeant': ['ussf-e8', 'SMSgt', 'E-8'], 'Chief Master Sergeant': ['ussf-e9', 'CMSgt', 'E-9'], 'Chief Master Sergeant of the Space Force': ['ussf-e9-cmssf', 'CMSSF', 'E-9'],
    },
    officer: {
      'Second Lieutenant': ['off-o1', '2d Lt', 'O-1'], 'First Lieutenant': ['off-o2', '1st Lt', 'O-2'], 'Captain': ['off-o3', 'Capt', 'O-3'], 'Major': ['off-o4', 'Maj', 'O-4'], 'Lieutenant Colonel': ['off-o5', 'Lt Col', 'O-5'], 'Colonel': ['off-o6', 'Col', 'O-6'], 'Brigadier General': ['off-o7', 'Brig Gen', 'O-7'], 'Major General': ['off-o8', 'Maj Gen', 'O-8'], 'Lieutenant General': ['off-o9', 'Lt Gen', 'O-9'], 'General': ['off-o10', 'Gen', 'O-10'],
    },
  },
  uscg: {
    enlisted: {
      'Seaman Recruit': ['uscg-e1', 'SR', 'E-1'], 'Seaman Apprentice': ['uscg-e2', 'SA', 'E-2'], 'Seaman': ['uscg-e3', 'SN', 'E-3'], 'Petty Officer Third Class': ['uscg-e4', 'PO3', 'E-4'], 'Petty Officer Second Class': ['uscg-e5', 'PO2', 'E-5'], 'Petty Officer First Class': ['uscg-e6', 'PO1', 'E-6'], 'Chief Petty Officer': ['uscg-e7', 'CPO', 'E-7'], 'Senior Chief Petty Officer': ['uscg-e8', 'SCPO', 'E-8'], 'Master Chief Petty Officer': ['uscg-e9', 'MCPO', 'E-9'], 'Master Chief Petty Officer of the Coast Guard': ['uscg-e9-mcpocg', 'MCPOCG', 'E-9'],
    },
    officer: {
      'Ensign': ['navy-o1', 'ENS', 'O-1'], 'Lieutenant (Junior Grade)': ['navy-o2', 'LTJG', 'O-2'], 'Lieutenant': ['navy-o3', 'LT', 'O-3'], 'Lieutenant Commander': ['navy-o4', 'LCDR', 'O-4'], 'Commander': ['navy-o5', 'CDR', 'O-5'], 'Captain': ['navy-o6', 'CAPT', 'O-6'], 'Rear Admiral (Lower Half)': ['navy-o7', 'RDML', 'O-7'], 'Rear Admiral (Upper Half)': ['navy-o8', 'RADM', 'O-8'], 'Vice Admiral': ['navy-o9', 'VADM', 'O-9'], 'Admiral': ['navy-o10', 'ADM', 'O-10'],
    },
  },
};

/** Rank Study for each branch: its cadet ranks, then the services its cadets learn (the first is its own). */
export const STUDY: Record<string, { cadet: Service; services: Service[] }> = {
  usmc: { cadet: 'cadet', services: ['usmc', 'navy'] },
  army: { cadet: 'ajrotc', services: ['army'] },
  navy: { cadet: 'njrotc', services: ['navy', 'usmc'] },
  usaf: { cadet: 'afjrotc', services: ['usaf', 'ussf'] },
  ussf: { cadet: 'afjrotc', services: ['ussf', 'usaf'] },
  uscg: { cadet: 'cgjrotc', services: ['uscg', 'navy'] },
};
export const SERVICE_NAMES: Record<string, string> = { usmc: 'Marine Corps', navy: 'Navy', army: 'Army', usaf: 'Air Force', ussf: 'Space Force', uscg: 'Coast Guard' };
export const isCadet = (s: Service) => !(s in SERVICE_NAMES);

export const rankOf = (service: Service, name: string): Rank | undefined => RANKS[service].enlisted[name] ?? RANKS[service].officer[name];

/** The ranks a rank fact names that have an insignia: its group's service, else its branch's cadet ranks. A billet can name two. */
export function factRanks(f: Fact): { service: Service; name: string }[] {
  if (f.module !== 'ranks') return [];
  const grouped = f.group?.match(/^(?:rank|paygrade|ins)-([a-z]+)-/)?.[1];
  const service = (grouped && grouped in RANKS ? grouped : STUDY[f.branch[0]]?.cadet) as Service | undefined;
  const name = f.group?.startsWith('paygrade-') ? f.q.match(/(?:a|an) (.+)\?$/)?.[1] : f.a;
  return service && name ? name.split(' or ').filter((n) => rankOf(service, n)?.[0]).map((n) => ({ service, name: n })) : [];
}

/** The cadet rank an app level stands for, junior first through the branch's cadet chart: XP promotes you from the
 *  lowest cadet rank up. Past the top rank you stay there. This is an app rank, not the cadet's rank in their unit. */
export function levelRank(branch: string, level: number): { name: string; service: Service } {
  const service = (STUDY[branch] ?? STUDY.usmc).cadet;
  const all = [...Object.keys(RANKS[service].enlisted), ...Object.keys(RANKS[service].officer)];
  return { name: all[Math.max(1, Math.min(level, all.length)) - 1], service };
}
