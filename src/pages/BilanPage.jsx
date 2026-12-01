import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  CalendarDays,
  Car,
  Building2,
  Trophy,
  Star,
  Flame,
  Coins,
  Sparkles,
  Camera,
} from "lucide-react";
import { useEntries } from "../context/EntriesContext";
import { useCurrency } from "../context/CurrencyContext";
import YearHeatmap from "../components/YearHeatmap";
import { countUniqueDays, formatHours } from "../lib/time";
import { useCountUp } from "../lib/useCountUp";

const MOIS_LONG = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

const RATES_KEY = "kyzenday:taux-par-employeur";

function readRates() {
  try {
    return JSON.parse(localStorage.getItem(RATES_KEY) || "{}");
  } catch {
    return {};
  }
}

// Grand nombre animé (compteur qui monte), avec un formateur optionnel.
function BigNumber({ value, format, unit, label, icon }) {
  const animated = useCountUp(value);
  const display = format ? format(animated) : Math.round(animated).toLocaleString("fr-FR");
  return (
    <div className="flex flex-col items-center px-2 py-3 text-center">
      <span className="mb-1 text-white/70">{icon}</span>
      <span className="text-3xl font-bold tabular-nums text-white sm:text-4xl">
        {display}
        {unit && <span className="ml-1 text-lg font-semibold text-white/80">{unit}</span>}
      </span>
      <span className="mt-1 text-xs font-medium uppercase tracking-wide text-white/70">
        {label}
      </span>
    </div>
  );
}

// Carte « temps fort » de l'année (meilleur mois, agence n°1…).
function Highlight({ icon, label, value, sub, accent = "teal" }) {
  const accents = {
    teal: "text-teal-700 dark:text-teal-400",
    amber: "text-amber-600 dark:text-amber-400",
    rose: "text-rose-600 dark:text-rose-400",
    sky: "text-sky-600 dark:text-sky-400",
  };
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <span className={`shrink-0 ${accents[accent]}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {label}
        </p>
        <p className="truncate text-lg font-bold text-slate-800 dark:text-slate-100">{value}</p>
        {sub && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

// Bilan annuel : rétrospective visuelle et animée d'une année de travail,
// à partir des données déjà saisies (heures, jours, km, agences). Un écran
// « fierté », distinct de l'onglet Année qui, lui, détaille les stats.
export default function BilanPage() {
  const { entries } = useEntries();
  const { format } = useCurrency();
  const navigate = useNavigate();
  const nowYear = new Date().getFullYear();

  // Années pour lesquelles il existe au moins une journée (plus récente
  // d'abord), pour proposer un sélecteur.
  const years = useMemo(() => {
    const set = new Set(entries.map((e) => e.date.slice(0, 4)));
    const list = [...set].filter(Boolean).sort().reverse();
    return list.length ? list.map(Number) : [nowYear];
  }, [entries, nowYear]);

  const [year, setYear] = useState(() => years[0]);

  const stats = useMemo(() => {
    const yearEntries = entries.filter((e) => e.date.startsWith(`${year}-`));
    const monthly = Array(12).fill(0);
    const byEmployeur = new Map();
    let heures = 0;
    let km = 0;
    let longestDay = { heures: 0, date: null };

    for (const e of yearEntries) {
      const h = Number(e.heures) || 0;
      heures += h;
      km += Number(e.km) || 0;
      monthly[Number(e.date.slice(5, 7)) - 1] += h;
      if (h > longestDay.heures) longestDay = { heures: h, date: e.date };
      const emp = (e.employeur || "").trim();
      if (emp) byEmployeur.set(emp, (byEmployeur.get(emp) || 0) + h);
    }

    const topMonthIdx = monthly.some((h) => h > 0) ? monthly.indexOf(Math.max(...monthly)) : -1;

    let topAgence = null;
    for (const [emp, h] of byEmployeur) {
      if (!topAgence || h > topAgence.heures) topAgence = { emp, heures: h };
    }

    // Revenu brut estimé à partir des taux par agence déjà saisis (si connus).
    const rates = readRates();
    let revenu = 0;
    let revenuPartiel = false;
    for (const [emp, h] of byEmployeur) {
      const taux = Number(rates[emp]);
      if (taux > 0) revenu += taux * h;
      else revenuPartiel = true; // au moins une agence sans taux → total partiel
    }

    return {
      count: yearEntries.length,
      heures,
      km,
      jours: countUniqueDays(yearEntries),
      agences: byEmployeur.size,
      monthly,
      topMonthIdx,
      topAgence,
      topAgencePct: topAgence && heures > 0 ? Math.round((topAgence.heures / heures) * 100) : 0,
      longestDay,
      revenu,
      revenuPartiel,
    };
  }, [entries, year]);

  const hasData = stats.count > 0;

  return (
    <div className="mx-auto max-w-xl px-4 pb-36 pt-6">
      <button
        onClick={() => navigate(-1)}
        className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-400"
      >
        <ArrowLeft size={16} /> Retour
      </button>

      {/* Sélecteur d'année (si plusieurs années saisies) */}
      {years.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`rounded-full px-3 py-1 text-sm font-medium transition ${
                y === year
                  ? "bg-teal-700 text-white dark:bg-teal-600"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      )}

      {/* Hero : titre + grands chiffres animés */}
      <section className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 shadow-lg shadow-teal-900/25">
        <div className="px-5 pt-6 pb-2 text-center">
          <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-white/80">
            <Sparkles size={15} /> Ton année en chiffres
          </p>
          <h1 className="mt-1 text-5xl font-extrabold tracking-tight text-white">{year}</h1>
        </div>

        {hasData ? (
          <div className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 sm:grid-cols-4">
            <div className="bg-gradient-to-br from-teal-600 to-teal-700">
              <BigNumber value={stats.heures} format={formatHours} label="Travaillées" icon={<Clock size={18} />} />
            </div>
            <div className="bg-gradient-to-br from-teal-600 to-teal-700">
              <BigNumber value={stats.jours} label={stats.jours > 1 ? "Jours" : "Jour"} icon={<CalendarDays size={18} />} />
            </div>
            <div className="bg-gradient-to-br from-teal-600 to-teal-700">
              <BigNumber value={stats.km} unit="km" label="Parcourus" icon={<Car size={18} />} />
            </div>
            <div className="bg-gradient-to-br from-teal-600 to-teal-700">
              <BigNumber value={stats.agences} label={stats.agences > 1 ? "Agences" : "Agence"} icon={<Building2 size={18} />} />
            </div>
          </div>
        ) : (
          <p className="px-5 pb-6 pt-2 text-center text-sm text-white/80">
            Aucune journée enregistrée en {year}. Reviens à la fin de l'année !
          </p>
        )}
      </section>

      {hasData && (
        <>
          {/* Temps forts */}
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            {stats.topMonthIdx >= 0 && (
              <Highlight
                icon={<Trophy size={22} />}
                label="Meilleur mois"
                value={<span className="capitalize">{MOIS_LONG[stats.topMonthIdx]}</span>}
                sub={`${formatHours(stats.monthly[stats.topMonthIdx])} travaillées`}
                accent="amber"
              />
            )}
            {stats.topAgence && (
              <Highlight
                icon={<Star size={22} />}
                label="Ton agence n°1"
                value={stats.topAgence.emp}
                sub={`${stats.topAgencePct}% de tes heures · ${formatHours(stats.topAgence.heures)}`}
                accent="teal"
              />
            )}
            {stats.longestDay.date && (
              <Highlight
                icon={<Flame size={22} />}
                label="Ta plus longue journée"
                value={formatHours(stats.longestDay.heures)}
                sub={`le ${stats.longestDay.date.slice(8)}/${stats.longestDay.date.slice(5, 7)}/${year}`}
                accent="rose"
              />
            )}
            {stats.revenu > 0 && (
              <Highlight
                icon={<Coins size={22} />}
                label={stats.revenuPartiel ? "Revenu brut estimé (partiel)" : "Revenu brut estimé"}
                value={format(stats.revenu)}
                sub={stats.revenuPartiel ? "certaines agences sans taux défini" : "d'après tes taux par agence"}
                accent="sky"
              />
            )}
          </div>

          {/* Carte de l'année (réutilise le composant existant) */}
          <YearHeatmap entries={entries} year={year} />

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400 dark:text-slate-500">
            <Camera size={14} /> Fais une capture d'écran pour garder ou partager ton bilan.
          </p>
        </>
      )}
    </div>
  );
}
