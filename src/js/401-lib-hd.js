/* ---------- HD, the Library of Unwritten Lives (Rift 7, v721): its three lights and its programs (31a HD.rift). Its parts are the files 40*; docs/RIFT7.md ----------
   libcat   the Catalogue: a warm key as of a hundred candles, violet ink in the shadows, gold in every rim, the black moon's cold in the sky's part
   libbind  the Silver Bindery: a silver moon, high and white, slate shadows, a cold rim
   libheav  the Ascent of Light: the sun in cloud, rose shadows, a golden rim ---------- */
if (typeof HD !== 'undefined' && HD.light) {
  HD.light('libcat', { l: [-0.60, -0.14, 0.79], key: [1.56, 1.28, 0.92], sky: [0.34, 0.30, 0.48], gnd: [0.32, 0.19, 0.11], rim: [1.22, 0.80, 0.38], shade: [0.14, 0.08, 0.17], ink: [0.05, 0.03, 0.06] });
  HD.light('libbind', { l: [-0.58, -0.14, 0.80], /* bluer than silver is: the film look over the game (05c) takes a fifth of the blue away */ key: [1.20, 1.42, 1.84], sky: [0.34, 0.47, 0.80], gnd: [0.20, 0.26, 0.42], rim: [0.76, 0.98, 1.44], shade: [0.10, 0.15, 0.32], ink: [0.05, 0.06, 0.11] });
  HD.light('libheav', { l: [-0.60, -0.16, 0.78], key: [1.50, 1.36, 1.42], sky: [0.56, 0.46, 0.78], gnd: [0.46, 0.30, 0.42], rim: [1.36, 0.86, 0.78], shade: [0.29, 0.17, 0.32], ink: [0.14, 0.06, 0.09] });
  /* the last hall (Nhalex): a black moon's cold edge and candles */ HD.light('liblast', { l: [-0.62, -0.20, 0.76], key: [1.62, 1.34, 1.18], sky: [0.40, 0.30, 0.64], gnd: [0.26, 0.15, 0.24], rim: [1.10, 0.72, 1.30], shade: [0.10, 0.06, 0.16], ink: [0.03, 0.02, 0.05] });
  if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.library)
    HD.rift('library', { cap: 24e6, /* stages 0 the Catalogue of Truth, 1 the Reading Galleries, 2 Syllax; 3 the Unfinished Fable, 4 the Silver Presses, 5 Vellum; 6 the False Procession, 7 the Gilded Stacks, 8 the Stair of Clouds, 9 Nhalex */
      ranges: c => ['core', 'libworld', 'libprops', 'libmech', 'libmons'].concat(c.stage === 2 ? 'libboss1' : c.stage === 5 ? 'libboss2' : c.stage === 9 ? 'libboss3' : [], typeof LIB_GUARDS !== 'undefined' && LIB_GUARDS ? LIB_GUARDS.ranges(c.stage) : []),
      light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'archive' ? 'libheav' : b === 'binding' ? 'libbind' : 'libcat'; } });
}
