// Swar, raga and tuning data + frequency → swar mapping.
(function (root) {
  const WEST = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // 12 swar positions relative to Sa. Devanagari uses ॒ (komal) and ॑ (tivra) marks.
  const SWARS = [
    { key: 'S', name: 'Sa',       deva: 'सा' },
    { key: 'r', name: 'Komal Re', deva: 'रे॒' },
    { key: 'R', name: 'Re',       deva: 'रे' },
    { key: 'g', name: 'Komal Ga', deva: 'ग॒' },
    { key: 'G', name: 'Ga',       deva: 'ग' },
    { key: 'm', name: 'Ma',       deva: 'म' },
    { key: 'M', name: 'Tivra Ma', deva: 'म॑' },
    { key: 'P', name: 'Pa',       deva: 'प' },
    { key: 'd', name: 'Komal Dha',deva: 'ध॒' },
    { key: 'D', name: 'Dha',      deva: 'ध' },
    { key: 'n', name: 'Komal Ni', deva: 'नि॒' },
    { key: 'N', name: 'Ni',       deva: 'नि' },
  ];

  // Cents above Sa for each swar position.
  const TUNINGS = {
    et:   [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100],
    // 16/15, 9/8, 6/5, 5/4, 4/3, 45/32, 3/2, 8/5, 5/3, 9/5, 15/8
    just: [0, 111.73, 203.91, 315.64, 386.31, 498.04, 590.22, 701.96, 813.69, 884.36, 1017.6, 1088.27],
  };

  // Ragas: allowed swars (keys from SWARS). aroha/avaroha are for display only.
  const RAGAS = [
    { id: 'chromatic', name: 'All 12 swars (chromatic)', swars: 'SrRgGmMPdDnN', thaat: '—' },
    { id: 'bilawal', name: 'Bilawal', swars: 'SRGmPDN', thaat: 'Bilawal' },
    { id: 'yaman', name: 'Yaman', swars: 'SRGMPDN', thaat: 'Kalyan', aroha: "N R G M D N S'", avaroha: "S' N D P M G R S" },
    { id: 'bhupali', name: 'Bhupali', swars: 'SRGPD', thaat: 'Kalyan', aroha: "S R G P D S'", avaroha: "S' D P G R S" },
    { id: 'durga', name: 'Durga', swars: 'SRmPD', thaat: 'Bilawal', aroha: "S R m P D S'", avaroha: "S' D P m R S" },
    { id: 'hamsadhwani', name: 'Hamsadhwani', swars: 'SRGPN', thaat: 'Bilawal', aroha: "S R G P N S'", avaroha: "S' N P G R S" },
    { id: 'bihag', name: 'Bihag', swars: 'SRGmMPDN', thaat: 'Bilawal', aroha: "N S G m P N S'", avaroha: "S' N D P M P G m G R S" },
    { id: 'kedar', name: 'Kedar', swars: 'SRGmMPDN', thaat: 'Kalyan' },
    { id: 'khamaj', name: 'Khamaj', swars: 'SRGmPDnN', thaat: 'Khamaj', aroha: "S G m P D N S'", avaroha: "S' n D P m G R S" },
    { id: 'desh', name: 'Desh', swars: 'SRGmPDnN', thaat: 'Khamaj', aroha: "S R m P N S'", avaroha: "S' n D P m G R G S" },
    { id: 'kalavati', name: 'Kalavati', swars: 'SGPDn', thaat: 'Khamaj' },
    { id: 'kafi', name: 'Kafi', swars: 'SRgmPDn', thaat: 'Kafi' },
    { id: 'bhimpalasi', name: 'Bhimpalasi', swars: 'SRgmPDn', thaat: 'Kafi', aroha: "n S g m P n S'", avaroha: "S' n D P m g R S" },
    { id: 'bageshree', name: 'Bageshree', swars: 'SRgmPDn', thaat: 'Kafi', aroha: "S g m D n S'", avaroha: "S' n D m P D g m g R S" },
    { id: 'patdeep', name: 'Patdeep', swars: 'SRgmPDN', thaat: 'Kafi', aroha: "n S g m P N S'", avaroha: "S' N D P m g R S" },
    { id: 'shivranjani', name: 'Shivranjani', swars: 'SRgPD', thaat: 'Kafi', aroha: "S R g P D S'", avaroha: "S' D P g R S" },
    { id: 'brindavani', name: 'Brindavani Sarang', swars: 'SRmPnN', thaat: 'Kafi', aroha: "N S R m P N S'", avaroha: "S' n P m R S" },
    { id: 'megh', name: 'Megh', swars: 'SRmPn', thaat: 'Kafi' },
    { id: 'madhuvanti', name: 'Madhuvanti', swars: 'SRgMPDN', thaat: 'Todi', aroha: "n S g M P N S'", avaroha: "S' N D P M g R S" },
    { id: 'kaushikdhwani', name: 'Kaushik Dhwani (Bhinna Shadja)', swars: 'SGmDN', thaat: 'Bilawal', aroha: "S G m D N S'", avaroha: "S' N D m G S" },
    { id: 'asavari', name: 'Asavari', swars: 'SRgmPdn', thaat: 'Asavari' },
    { id: 'darbari', name: 'Darbari Kanada', swars: 'SRgmPdn', thaat: 'Asavari' },
    { id: 'jaunpuri', name: 'Jaunpuri', swars: 'SRgmPdn', thaat: 'Asavari' },
    { id: 'malkauns', name: 'Malkauns', swars: 'Sgmdn', thaat: 'Bhairavi', aroha: "n S g m d n S'", avaroha: "S' n d m g m g S" },
    { id: 'bhairavi', name: 'Bhairavi', swars: 'SrgmPdn', thaat: 'Bhairavi' },
    { id: 'bilaskhani', name: 'Bilaskhani Todi', swars: 'SrgmPdn', thaat: 'Bhairavi' },
    { id: 'bhairav', name: 'Bhairav', swars: 'SrGmPdN', thaat: 'Bhairav', aroha: "S r G m P d N S'", avaroha: "S' N d P m G r S" },
    { id: 'ahirbhairav', name: 'Ahir Bhairav', swars: 'SrGmPDn', thaat: 'Bhairav' },
    { id: 'jogia', name: 'Jogia', swars: 'SrmPdN', thaat: 'Bhairav' },
    { id: 'kirwani', name: 'Kirwani', swars: 'SRgmPdN', thaat: '—' },
    { id: 'charukeshi', name: 'Charukeshi', swars: 'SRGmPdn', thaat: '—' },
    { id: 'jog', name: 'Jog', swars: 'SgGmPn', thaat: 'Khamaj' },
    { id: 'todi', name: 'Miyan ki Todi', swars: 'SrgMPdN', thaat: 'Todi' },
    { id: 'multani', name: 'Multani', swars: 'SrgMPdN', thaat: 'Todi' },
    { id: 'purvi', name: 'Purvi', swars: 'SrGmMPdN', thaat: 'Purvi' },
    { id: 'puriyadhanashree', name: 'Puriya Dhanashree', swars: 'SrGMPdN', thaat: 'Purvi' },
    { id: 'marwa', name: 'Marwa', swars: 'SrGMDN', thaat: 'Marwa' },
    { id: 'puriya', name: 'Puriya', swars: 'SrGMDN', thaat: 'Marwa' },
    { id: 'lalit', name: 'Lalit', swars: 'SrGmMdN', thaat: 'Marwa' },
    { id: 'hindol', name: 'Hindol', swars: 'SGMDN', thaat: 'Kalyan' },
    { id: 'custom', name: 'Custom (click swars)', swars: 'SRGmPDN', thaat: '—' },
  ];

  const SAPTAK = { '-2': 'Ati-mandra saptak', '-1': 'Mandra saptak (lower)', '0': 'Madhya saptak (middle)', '1': 'Taar saptak (upper)', '2': 'Ati-taar saptak' };

  function noteFreq(noteIndex, octave, a4) {
    const midi = 12 * (octave + 1) + noteIndex;
    return a4 * Math.pow(2, (midi - 69) / 12);
  }

  function swarIndexOfKey(k) { return SWARS.findIndex((s) => s.key === k); }

  // Map a frequency to the nearest swar.
  // allowed: Set of swar indices in the raga.
  // Returns nearest chromatic swar, its deviation, and nearest raga swar if different.
  function analyze(freq, saFreq, tuning, allowed) {
    const cents = 1200 * Math.log2(freq / saFreq);
    const tbl = TUNINGS[tuning] || TUNINGS.et;

    function nearest(filter) {
      let best = null;
      const baseOct = Math.floor(cents / 1200);
      for (let o = baseOct - 1; o <= baseOct + 1; o++) {
        for (let i = 0; i < 12; i++) {
          if (filter && !filter.has(i)) continue;
          const target = o * 1200 + tbl[i];
          const dev = cents - target;
          if (!best || Math.abs(dev) < Math.abs(best.dev)) best = { index: i, octave: o, dev, targetCents: target };
        }
      }
      if (best) best.targetFreq = saFreq * Math.pow(2, best.targetCents / 1200);
      return best;
    }

    const chromatic = nearest(null);
    const inRaga = allowed.has(chromatic.index);
    const ragaNearest = inRaga ? chromatic : nearest(allowed);
    return { cents, chromatic, inRaga, ragaNearest };
  }

  root.Music = { WEST, SWARS, TUNINGS, RAGAS, SAPTAK, noteFreq, analyze, swarIndexOfKey };
  if (typeof module !== 'undefined') module.exports = root.Music;
})(typeof window !== 'undefined' ? window : globalThis);
