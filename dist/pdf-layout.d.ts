export declare const CHARTE_PDF: Readonly<{
    bleu: "#16233F";
    or: "#D89B5C";
    texte: "#28324A";
    secondaire: "#6B7488";
    filet: "#E3E6ED";
    fond: "#F5F6F9";
    marge: 42;
    tailleTexte: 10.5;
    police: "Roboto";
    hauteurEntete: 70;
    hauteurPied: 66;
}>;
export declare const MARGES_PDF: [number, number, number, number];
export type ContexteMiseEnPagePdf = {
    titre?: string;
    sousTitre?: string;
    identite?: string;
    pied?: readonly string[];
    langue?: string;
    site?: string;
};
/** Roboto embarquée ne couvre pas l’espace fine insécable U+202F. Adapter
 * uniquement la présentation à U+00A0 (insécable également), jamais les données
 * métier. Les fonctions pdfmake, buffers et objets non simples restent intacts.
 * Aucun objet source n'est modifié.
 */
export declare function normaliserTypographiePdf<T>(valeur: T): T;
/** Ne modifie ni les blocs métier ni la page source. Les deux applications
 * appliquent cette fonction une fois, juste avant de rendre avec pdfmake.
 * Les marges latérales/haute sont toujours identiques ; le pied légal peut
 * réserver quelques lignes supplémentaires pour ne jamais masquer le texte.
 * Les originaux importés ou assemblés ne passent pas par ce décorateur.
 */
export declare function appliquerMiseEnPagePdf<T extends object>(definition: T, contexte?: ContexteMiseEnPagePdf): T;
