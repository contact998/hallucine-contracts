/**
 * Charte PDF unique Hallucine, commune au CRM (serveur) et au site
 * (serveur, build et navigateur). Aucune dépendance moteur, accès réseau,
 * donnée métier ou fichier externe : uniquement le format de présentation.
 */
import { LOGO_PDF } from "./logo-pdf.js";

export const CHARTE_PDF = Object.freeze({
  bleu: "#16233F", or: "#D89B5C", texte: "#28324A", secondaire: "#6B7488",
  filet: "#E3E6ED", fond: "#F5F6F9", marge: 42, tailleTexte: 10.5,
  police: "Roboto", hauteurEntete: 70, hauteurPied: 66,
});
export const MARGES_PDF: [number, number, number, number] = [42, 84, 42, 66];
export type ContexteMiseEnPagePdf = {
  titre?: string;
  sousTitre?: string;
  identite?: string;
  pied?: readonly string[];
  langue?: string;
  site?: string;
};
type TaillePage = { width: number; height: number };

/** Roboto embarquée ne couvre pas l’espace fine insécable U+202F. Adapter
 * uniquement la présentation à U+00A0 (insécable également), jamais les données
 * métier. Les fonctions pdfmake, buffers et objets non simples restent intacts.
 * Aucun objet source n'est modifié.
 */
export function normaliserTypographiePdf<T>(valeur: T): T {
  if (typeof valeur === "string") return valeur.replace(/\u202f/g, "\u00a0") as T;
  if (Array.isArray(valeur)) {
    const copie = valeur.map(v => normaliserTypographiePdf(v));
    return (copie.some((v, i) => v !== valeur[i]) ? copie : valeur) as T;
  }
  if (valeur && typeof valeur === "object" && Object.getPrototypeOf(valeur) === Object.prototype) {
    const entrees = Object.entries(valeur);
    const copie = entrees.map(([k, v]) => [k, normaliserTypographiePdf(v)] as const);
    if (copie.some(([, v], i) => v !== entrees[i][1])) return Object.fromEntries(copie) as T;
  }
  return valeur;
}

function texteCourt(value: unknown, limite: number): string {
  if (typeof value !== "string") return "";
  const texte = value.replace(/\s+/g, " ").trim();
  return texte.length > limite ? texte.slice(0, limite - 1).trimEnd() + "…" : texte;
}
function valeurObjet(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

/** Ne modifie ni les blocs métier ni la page source. Les deux applications
 * appliquent cette fonction une fois, juste avant de rendre avec pdfmake.
 * Les marges latérales/haute sont toujours identiques ; le pied légal peut
 * réserver quelques lignes supplémentaires pour ne jamais masquer le texte.
 * Les originaux importés ou assemblés ne passent pas par ce décorateur.
 */
export function appliquerMiseEnPagePdf<T extends object>(definition: T, contexte: ContexteMiseEnPagePdf = {}): T {
  definition = normaliserTypographiePdf(definition);
  contexte = normaliserTypographiePdf(contexte);
  const d = definition as Record<string, unknown>;
  const info = valeurObjet(d.info);
  const titre = texteCourt(contexte.titre ?? info.title, 112);
  const sousTitre = texteCourt(contexte.sousTitre, 112);
  const identite = texteCourt(contexte.identite, 150) || "HALLUCINE";
  const mentions = (contexte.pied ?? []).map(s => s.trim()).filter(Boolean);
  const site = contexte.site && /^hallucinecran\.(fr|com|de|es|it|pt|uk)$/.test(contexte.site) ? contexte.site : "hallucinecran.fr";
  const lignesPied = [...new Set([identite, ...mentions, site])];
  const c = CHARTE_PDF;
  // Estimation conservatrice pour la largeur minimale A4 portrait : un pied
  // très long agrandit la marge inférieure, au lieu de recouvrir le contenu.
  const lignesEstimees = lignesPied.reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 92)), 0);
  const piedReserve = Math.max(c.hauteurPied, 26 + lignesEstimees * 10);
  return {
    ...definition,
    pageSize: d.pageSize ?? "A4",
    pageMargins: [MARGES_PDF[0], MARGES_PDF[1], MARGES_PDF[2], piedReserve],
    language: contexte.langue ?? d.language,
    defaultStyle: { ...valeurObjet(d.defaultStyle), fontSize: c.tailleTexte, color: c.texte, lineHeight: 1.15 },
    header: (_page: number, _total: number, taille: TaillePage) => ({
      stack: [
        { canvas: [
          { type: "rect", x: 0, y: 0, w: taille.width, h: c.hauteurEntete - 3, color: c.bleu },
          { type: "rect", x: 0, y: c.hauteurEntete - 3, w: taille.width, h: 3, color: c.or },
        ], absolutePosition: { x: 0, y: 0 } },
        { columns: [
          { image: LOGO_PDF, fit: [67, 51], width: 67 },
          { stack: [
            { text: titre, bold: true, fontSize: 13, color: "#FFFFFF", alignment: "right", lineHeight: 1.03 },
            ...(sousTitre ? [{ text: sousTitre, fontSize: 8, color: "#FFFFFF", alignment: "right", margin: [0, 3, 0, 0] }] : []),
          ], width: "*" },
        ], columnGap: 14, margin: [c.marge, 8, c.marge, 0] },
      ],
    }),
    footer: (page: number, total: number, taille: TaillePage) => ({
      stack: [
        { canvas: [{ type: "line", x1: 0, y1: 0, x2: Math.max(1, taille.width - 2 * c.marge), y2: 0, lineWidth: 0.75, lineColor: c.filet }], margin: [0, 0, 0, 6] },
        { columns: [
          { stack: lignesPied.map((ligne, i) => ({ text: ligne, bold: i === 0, ...(ligne === site ? { link: "https://" + site } : {}) })), width: "*" },
          { text: `${page} / ${total}`, width: "auto", alignment: "right" },
        ], columnGap: 10 },
      ], margin: [c.marge, 8, c.marge, 0], fontSize: 7.5, lineHeight: 1.09, color: c.secondaire,
    }),
  } as T;
}
