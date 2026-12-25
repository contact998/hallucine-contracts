import { describe, expect, it } from "vitest";
import { appliquerMiseEnPagePdf, normaliserTypographiePdf, CHARTE_PDF, MARGES_PDF } from "./pdf-layout.js";

type Cadre = (_p: number, _t: number, taille: { width: number; height: number }) => unknown;
type DefinitionTest = {
  content: unknown[]; pageOrientation: string; pageMargins: number[]; defaultStyle: object;
  header: Cadre; footer: Cadre; info: { title: string };
};
const taille = { width: 595.28, height: 841.89 };
const source: DefinitionTest = {
  content: [{ text: "Données métier intactes" }], pageOrientation: "landscape",
  pageMargins: [0, 0, 0, 0], defaultStyle: { font: "Police" },
  header: () => ({ text: "ANCIEN EN-TÊTE" }), footer: () => ({ text: "ANCIEN PIED" }),
  info: { title: "Devis D-123" },
};

describe("contrat de présentation PDF commun", () => {
  it("remplace le cadre, préserve contenu, orientation et police compatible", () => {
    const d = appliquerMiseEnPagePdf(source, { titre: "Devis D-123" });
    expect(d.content).toBe(source.content);
    expect(d.pageOrientation).toBe(source.pageOrientation);
    expect(d.pageMargins).toEqual(MARGES_PDF);
    expect(d.defaultStyle).toMatchObject({ font: "Police", fontSize: CHARTE_PDF.tailleTexte, color: CHARTE_PDF.texte });
    expect(source.pageMargins).toEqual([0,0,0,0]);
    const entete = JSON.stringify(d.header(1, 3, taille));
    expect(entete).toContain("data:image/png;base64,");
    expect(entete).toContain(CHARTE_PDF.bleu);
    expect(entete).toContain("Devis D-123");
    expect(entete).not.toContain("ANCIEN EN-TÊTE");
    expect(d.header(1, 3, taille)).toEqual(d.header(2, 3, taille));
  });
  it("affiche mentions et pagination, et n'accepte que les sites Hallucine", () => {
    const contexte = { pied: ["SIRET 123", "TVA FR00"], site: "hallucinecran.de" };
    const d = appliquerMiseEnPagePdf(source, contexte);
    const pied = JSON.stringify(d.footer(2, 3, taille));
    expect(pied).toContain("SIRET 123");
    expect(pied).toContain("TVA FR00");
    expect(pied).toContain("2 / 3");
    expect(pied).toContain("https://hallucinecran.de");
    expect(JSON.stringify(appliquerMiseEnPagePdf(source, { site: "hallucinecran.uk" }).footer(1, 1, taille))).toContain("https://hallucinecran.uk");
    expect(pied).not.toContain("ANCIEN PIED");
    expect(JSON.stringify(appliquerMiseEnPagePdf(source, { site: "evil.invalid" }).footer(1, 1, taille))).toContain("https://hallucinecran.fr");
    expect(JSON.stringify(appliquerMiseEnPagePdf(source, { site: "evil.invalid" }).footer(1, 1, taille))).not.toContain("evil.invalid");
  });
  it("conserve les espaces insécables dans le rendu sans modifier les données métier", () => {
    const original = { content: [{ text: "7\u202f700 €" }] };
    const rendu = appliquerMiseEnPagePdf(original);
    expect(rendu.content[0].text).toBe("7\u00a0700 €");
    expect(original.content[0].text).toBe("7\u202f700 €");
    const callback = () => "test";
    expect(normaliserTypographiePdf(callback)).toBe(callback);
  });
  it("réserve une zone plus grande pour les longues mentions légales", () => {
    const d = appliquerMiseEnPagePdf(source, { pied: ["une mention légale ".repeat(30)] });
    expect(d.pageMargins[3]).toBeGreaterThan(MARGES_PDF[3]);
  });
});
