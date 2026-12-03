// P19: historická jména admirálů. Schopnosti jsou vlastní (počítají se při startu a najmutí z hashe); jména se přiřazují postupně.
// Když jména dojdou, vzniká vymyšlený admirál podle kultury země (stejné seznamy jako u generálů).
export const HIST_ADMIRALS = {
  GER: ['Erich Raeder', 'Günther Lütjens', 'Wilhelm Marschall', 'Karl Dönitz', 'Rolf Carls', 'Otto Ciliax', 'Oskar Kummetz', 'Alfred Saalwächter', 'Otto Schniewind', 'Hermann Boehm'],
  ENG: ['Andrew Cunningham', 'John Tovey', 'James Somerville', 'Bruce Fraser', 'Henry Harwood', 'Philip Vian', 'Dudley Pound', 'Charles Forbes', 'Bertram Ramsay', 'Max Horton'],
  FRA: ['François Darlan', 'Marcel Gensoul', 'Jean de Laborde', 'René-Émile Godfroy', 'Jean-Pierre Esteva', 'Jean-Marie Abrial', 'Émile Muselier', "Georges Thierry d'Argenlieu"],
  ITA: ['Inigo Campioni', 'Angelo Iachino', 'Domenico Cavagnari', 'Arturo Riccardi', 'Carlo Bergamini', 'Alberto Da Zara', 'Luigi Sansonetti'],
  USA: ['Chester Nimitz', 'William Halsey', 'Raymond Spruance', 'Ernest King', 'Frank Jack Fletcher', 'Husband Kimmel', 'Marc Mitscher', 'Thomas Kinkaid', 'Richmond Turner', 'Royal Ingersoll'],
  JAP: ['Isoroku Jamamoto', 'Čúiči Nagumo', 'Mineiči Koga', 'Džisaburó Ozawa', 'Nobutake Kondó', 'Gun’iči Mikawa', 'Takeo Kurita', 'Šigejoši Inoue', 'Soemu Tojoda', 'Kijohide Šima'],
  SOV: ['Nikolaj Kuzněcov', 'Vladimir Tribuc', 'Filipp Okťabrskij', 'Arsenij Golovko', 'Ivan Jumašev', 'Lev Galler'],
};
