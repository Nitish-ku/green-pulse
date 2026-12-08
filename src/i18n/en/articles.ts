// Farming Guide articles (English). Hindi and Kannada files must keep the same structure and number of points.
const articles = {
  soil: {
    title: 'Soil improvement',
    summary: 'Healthy soil means healthy crops. Simple steps to make your soil richer, looser and better at holding water.',
    sections: [
      { h: 'Know your soil', points: [
        'Get a free soil test through the Soil Health Card scheme every 2-3 years.',
        'Take soil samples from 8-10 spots in a zig-zag pattern at 15 cm depth and mix them.',
        'The test tells you pH, organic carbon and N, P, K levels, so you buy only the fertilizer you need.',
      ] },
      { h: 'Add organic matter', points: [
        'Apply 4-5 tonnes of well-rotted farmyard manure (FYM) or compost per acre every season.',
        'Do not burn crop residue; mix it into the soil or use it as mulch.',
        'Grow green manure crops like dhaincha or sunhemp and plough them in at flowering.',
      ] },
      { h: 'Correct problem soils', points: [
        'Acidic soil (pH below 5.5): apply agricultural lime as per soil test.',
        'Alkaline or sodic soil (pH above 8.5): apply gypsum and plenty of organic matter.',
        'Saline soil: improve drainage and leach salts with good-quality water.',
      ] },
      { h: 'Protect the topsoil', points: [
        'Plough across the slope and make bunds to stop soil erosion.',
        'Keep the soil covered with crops or mulch as much as possible.',
        'Avoid ploughing wet soil; it destroys soil structure.',
      ] },
    ],
  },
  fertilizer: {
    title: 'Fertilizer management',
    summary: 'Use the right fertilizer, in the right amount, at the right time and in the right place.',
    sections: [
      { h: 'The 4 rights', points: [
        'Right source: use urea for nitrogen, DAP or SSP for phosphorus and MOP for potassium.',
        'Right dose: follow your soil test. More fertilizer does not mean more yield.',
        'Right time: give phosphorus and potassium at sowing; give nitrogen in 2-3 splits.',
        'Right place: put fertilizer near the roots, not spread on the surface.',
      ] },
      { h: 'Understanding fertilizer bags', points: [
        'Urea has 46% nitrogen (N).',
        'DAP has 18% nitrogen and 46% phosphorus (P₂O₅).',
        'MOP has 60% potassium (K₂O).',
        'SSP has 16% phosphorus plus sulphur and calcium.',
      ] },
      { h: 'Save money', points: [
        'Use biofertilizers like Rhizobium, Azospirillum and PSB; they are cheap and save 20-25% fertilizer.',
        'Use neem-coated urea; it releases nitrogen slowly and reduces loss.',
        'Do not top-dress urea just before heavy rain; it washes away.',
      ] },
      { h: 'Micronutrients', points: [
        'Zinc deficiency is common in paddy, wheat and maize; apply zinc sulphate as per soil test.',
        'Iron, boron and sulphur deficiencies show special leaf symptoms; use Plant Doctor to check.',
      ] },
    ],
  },
  irrigation: {
    title: 'Irrigation techniques',
    summary: 'Every drop counts. Choose a method that matches your crop, soil and water source.',
    sections: [
      { h: 'Drip irrigation', points: [
        'Water reaches the root drop by drop; saves 30-50% water and increases yield.',
        'Best for vegetables, cotton, sugarcane, fruit crops and wide-spaced crops.',
        'Fertilizer can be given through drip (fertigation).',
      ] },
      { h: 'Sprinkler irrigation', points: [
        'Water is sprayed like rain; saves 20-30% water.',
        'Good for wheat, pulses, groundnut and uneven or sandy land.',
        'Avoid in strong wind and for crops sensitive to leaf diseases.',
      ] },
      { h: 'Surface methods', points: [
        'Furrow irrigation suits row crops; alternate-furrow irrigation saves more water.',
        'Border and basin irrigation suit wheat and close-growing crops on level land.',
        'For paddy, use Alternate Wetting and Drying (AWD) instead of continuous flooding.',
      ] },
      { h: 'When to irrigate', points: [
        'Never miss water at critical stages like flowering and grain or pod filling.',
        'Check soil moisture at root depth by hand before irrigating.',
        'Irrigate in the early morning or evening.',
        'Under the PMKSY scheme (Per Drop More Crop) small farmers get a large subsidy on drip and sprinkler systems.',
      ] },
    ],
  },
  organic: {
    title: 'Organic farming',
    summary: 'Grow crops without chemical fertilizers and pesticides, using natural inputs and healthy soil.',
    sections: [
      { h: 'Feeding the soil', points: [
        'Use FYM, compost, vermicompost and green manure as the main nutrient sources.',
        'Use biofertilizers: Rhizobium for pulses, Azospirillum for cereals, PSB for phosphorus.',
        'Prepare jeevamrut or liquid manure on the farm to boost soil life.',
      ] },
      { h: 'Natural pest control', points: [
        'Spray neem seed kernel extract (NSKE) 5% or neem oil against sucking pests and caterpillars.',
        'Use bio-agents like Trichoderma, Pseudomonas, Beauveria and NPV.',
        'Use traps (pheromone, yellow and blue sticky, light traps) and trap crops like marigold.',
      ] },
      { h: 'Getting certified', points: [
        'Organic certification needs 2-3 years of conversion without chemicals.',
        'The PGS-India system and the Paramparagat Krishi Vikas Yojana (PKVY) help farmer groups get certified.',
        'Certified organic produce can get 20-40% higher prices.',
      ] },
      { h: 'Be realistic', points: [
        'Yields may fall 10-20% in the first years and recover as soil improves.',
        'Start organic on part of your land first.',
      ] },
    ],
  },
  rotation: {
    title: 'Crop rotation',
    summary: 'Changing crops season to season breaks pest cycles and keeps the soil fertile.',
    sections: [
      { h: 'Why rotate', points: [
        'Growing the same crop again and again builds up pests, diseases and weeds.',
        'Different crops take different nutrients from different soil depths.',
        'Pulses add nitrogen to the soil for the next crop.',
      ] },
      { h: 'Good rotations', points: [
        'Paddy followed by chickpea, green gram or mustard.',
        'Maize followed by chickpea or wheat.',
        'Cotton followed by wheat or chickpea.',
        'Groundnut followed by jowar or ragi.',
        'Soybean followed by wheat or chickpea.',
      ] },
      { h: 'Avoid', points: [
        'Tomato, chilli and potato after each other: they share many diseases.',
        'Pulses after pulses in fields with wilt problems.',
        'The same crop for more than two seasons in a row.',
      ] },
    ],
  },
  pests: {
    title: 'Pest management (IPM)',
    summary: 'Integrated Pest Management combines several safe methods and uses chemicals only when really needed.',
    sections: [
      { h: 'Prevention first', points: [
        'Choose resistant varieties and treat seed before sowing.',
        'Sow on time and keep the field and its borders free of weeds.',
        'Grow border or trap crops like marigold, maize or jowar.',
      ] },
      { h: 'Monitoring', points: [
        'Walk through the field twice a week; check both sides of the leaves.',
        'Use pheromone traps (5 per acre) and sticky traps to see when pests arrive.',
        'Act when pests cross the economic threshold level, not at the first insect.',
      ] },
      { h: 'Control steps', points: [
        'Mechanical: hand-pick egg masses and larvae and remove dead hearts.',
        'Biological: release Trichogramma, use NPV, Beauveria or Bt sprays.',
        'Botanical: neem-based sprays.',
        'Chemical: only registered products at label dose, rotating active ingredients.',
      ] },
      { h: 'Protect friendly insects', points: [
        'Ladybird beetles, spiders, wasps and birds eat pests for free.',
        'Avoid broad-spectrum sprays that kill these natural enemies.',
      ] },
    ],
  },
  disease: {
    title: 'Disease prevention',
    summary: 'Most plant diseases are easier to prevent than to cure.',
    sections: [
      { h: 'Healthy start', points: [
        'Use certified, disease-free seed and seedlings.',
        'Treat seed with Trichoderma or a registered seed dresser.',
        'Do not use seed from a diseased crop.',
      ] },
      { h: 'Field hygiene', points: [
        'Remove and destroy infected plants early.',
        'Clean tools and do not move soil from infected fields.',
        'Remove crop residue that carries disease after harvest.',
      ] },
      { h: 'Weather watch', points: [
        'Fungal diseases spread fast in humid, cloudy weather; inspect crops more often then.',
        'Avoid evening irrigation and overhead watering during humid periods.',
        'Use the weather card on your dashboard to plan preventive sprays.',
      ] },
      { h: 'When in doubt', points: [
        'Use Plant Doctor with clear close-up photos.',
        'Confirm serious problems with your Krishi Vigyan Kendra (KVK) or call the Kisan Call Centre at 1800-180-1551.',
      ] },
    ],
  },
  sustainable: {
    title: 'Sustainable agriculture',
    summary: 'Farm in a way that keeps your land, water and income healthy for your children.',
    sections: [
      { h: 'Save water', points: [
        'Use drip or sprinkler irrigation and mulching.',
        'Build farm ponds and recharge borewells with rainwater.',
        'Choose crops that match your water availability.',
      ] },
      { h: 'Diversify', points: [
        'Grow more than one crop; add pulses and millets.',
        'Combine crops with dairy, poultry, fish or bee-keeping (integrated farming).',
        'Plant trees on bunds for fodder, fuel and extra income.',
      ] },
      { h: 'Reduce chemicals', points: [
        'Follow soil-test-based fertilizer and IPM.',
        'Never burn crop residue; make compost or mulch.',
      ] },
      { h: 'Climate-smart farming', points: [
        'Choose short-duration and drought-tolerant varieties in low-rainfall areas.',
        'Get crop insurance under PMFBY to protect against weather losses.',
      ] },
    ],
  },
  schemes: {
    title: 'Government schemes',
    summary: 'Important central government schemes for farmers. Check eligibility and apply through your local agriculture office or the official portal.',
    sections: [
      { h: 'Income and credit', points: [
        'PM-KISAN: income support of ₹6,000 per year paid in three instalments to eligible farmer families (pmkisan.gov.in).',
        'Kisan Credit Card (KCC): low-interest crop loans from banks, with interest subvention for timely repayment.',
      ] },
      { h: 'Insurance', points: [
        'Pradhan Mantri Fasal Bima Yojana (PMFBY): crop insurance against natural calamities, pests and diseases at low premium (pmfby.gov.in).',
      ] },
      { h: 'Soil, water and inputs', points: [
        'Soil Health Card: free soil testing with fertilizer recommendations (soilhealth.dac.gov.in).',
        'PMKSY - Per Drop More Crop: subsidy for drip and sprinkler irrigation.',
        'Paramparagat Krishi Vikas Yojana (PKVY): support for organic farming clusters.',
      ] },
      { h: 'Markets and advice', points: [
        'e-NAM: online national agriculture market to compare and sell at better prices (enam.gov.in).',
        'Minimum Support Price (MSP): government procurement at announced prices for notified crops.',
        'Kisan Call Centre: free expert advice in local languages, call 1800-180-1551.',
      ] },
    ],
  },
};

export default articles;
export type ArticlesDict = typeof articles;
