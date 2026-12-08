/**
 * Indian states and UTs with a coarse climate baseline used ONLY when live/historical weather
 * cannot be fetched. [kharif mean temp, rabi mean temp, zaid mean temp, annual rainfall mm].
 * bigha: default acres per bigha (varies by state; farmer can edit).
 */
export interface StateInfo {
  code: string;
  name: string; // English name, matched against geocoder admin1
  local: { hi: string; kn: string };
  climate: [number, number, number, number];
  bigha: number;
}

export const STATES: StateInfo[] = [
  { code: 'AP', name: 'Andhra Pradesh', local: { hi: 'आंध्र प्रदेश', kn: 'ಆಂಧ್ರ ಪ್ರದೇಶ' }, climate: [29, 25, 32, 940], bigha: 0.625 },
  { code: 'AR', name: 'Arunachal Pradesh', local: { hi: 'अरुणाचल प्रदेश', kn: 'ಅರುಣಾಚಲ ಪ್ರದೇಶ' }, climate: [24, 14, 20, 2780], bigha: 0.33 },
  { code: 'AS', name: 'Assam', local: { hi: 'असम', kn: 'ಅಸ್ಸಾಂ' }, climate: [28, 19, 25, 2400], bigha: 0.33 },
  { code: 'BR', name: 'Bihar', local: { hi: 'बिहार', kn: 'ಬಿಹಾರ' }, climate: [30, 18, 30, 1170], bigha: 0.625 },
  { code: 'CG', name: 'Chhattisgarh', local: { hi: 'छत्तीसगढ़', kn: 'ಛತ್ತೀಸ್‌ಗಢ' }, climate: [28, 21, 32, 1290], bigha: 0.625 },
  { code: 'GA', name: 'Goa', local: { hi: 'गोवा', kn: 'ಗೋವಾ' }, climate: [27, 26, 29, 3000], bigha: 0.625 },
  { code: 'GJ', name: 'Gujarat', local: { hi: 'गुजरात', kn: 'ಗುಜರಾತ್' }, climate: [30, 22, 32, 830], bigha: 0.4 },
  { code: 'HR', name: 'Haryana', local: { hi: 'हरियाणा', kn: 'ಹರಿಯಾಣ' }, climate: [31, 16, 30, 550], bigha: 0.2 },
  { code: 'HP', name: 'Himachal Pradesh', local: { hi: 'हिमाचल प्रदेश', kn: 'ಹಿಮಾಚಲ ಪ್ರದೇಶ' }, climate: [22, 9, 18, 1250], bigha: 0.2 },
  { code: 'JH', name: 'Jharkhand', local: { hi: 'झारखंड', kn: 'ಜಾರ್ಖಂಡ್' }, climate: [28, 19, 29, 1300], bigha: 0.33 },
  { code: 'KA', name: 'Karnataka', local: { hi: 'कर्नाटक', kn: 'ಕರ್ನಾಟಕ' }, climate: [25, 23, 28, 1150], bigha: 0.625 },
  { code: 'KL', name: 'Kerala', local: { hi: 'केरल', kn: 'ಕೇರಳ' }, climate: [27, 27, 29, 3000], bigha: 0.625 },
  { code: 'MP', name: 'Madhya Pradesh', local: { hi: 'मध्य प्रदेश', kn: 'ಮಧ್ಯ ಪ್ರದೇಶ' }, climate: [28, 18, 32, 1120], bigha: 0.625 },
  { code: 'MH', name: 'Maharashtra', local: { hi: 'महाराष्ट्र', kn: 'ಮಹಾರಾಷ್ಟ್ರ' }, climate: [27, 23, 31, 1180], bigha: 0.625 },
  { code: 'MN', name: 'Manipur', local: { hi: 'मणिपुर', kn: 'ಮಣಿಪುರ' }, climate: [24, 15, 21, 1500], bigha: 0.33 },
  { code: 'ML', name: 'Meghalaya', local: { hi: 'मेघालय', kn: 'ಮೇಘಾಲಯ' }, climate: [23, 14, 20, 2800], bigha: 0.33 },
  { code: 'MZ', name: 'Mizoram', local: { hi: 'मिज़ोरम', kn: 'ಮಿಜೋರಾಂ' }, climate: [24, 17, 22, 2500], bigha: 0.33 },
  { code: 'NL', name: 'Nagaland', local: { hi: 'नागालैंड', kn: 'ನಾಗಾಲ್ಯಾಂಡ್' }, climate: [24, 14, 21, 1800], bigha: 0.33 },
  { code: 'OD', name: 'Odisha', local: { hi: 'ओडिशा', kn: 'ಒಡಿಶಾ' }, climate: [29, 22, 31, 1450], bigha: 0.33 },
  { code: 'PB', name: 'Punjab', local: { hi: 'पंजाब', kn: 'ಪಂಜಾಬ್' }, climate: [31, 15, 29, 650], bigha: 0.2 },
  { code: 'RJ', name: 'Rajasthan', local: { hi: 'राजस्थान', kn: 'ರಾಜಸ್ಥಾನ' }, climate: [31, 18, 32, 575], bigha: 0.625 },
  { code: 'SK', name: 'Sikkim', local: { hi: 'सिक्किम', kn: 'ಸಿಕ್ಕಿಂ' }, climate: [18, 9, 15, 2700], bigha: 0.33 },
  { code: 'TN', name: 'Tamil Nadu', local: { hi: 'तमिलनाडु', kn: 'ತಮಿಳುನಾಡು' }, climate: [29, 26, 31, 950], bigha: 0.625 },
  { code: 'TS', name: 'Telangana', local: { hi: 'तेलंगाना', kn: 'ತೆಲಂಗಾಣ' }, climate: [28, 24, 32, 900], bigha: 0.625 },
  { code: 'TR', name: 'Tripura', local: { hi: 'त्रिपुरा', kn: 'ತ್ರಿಪುರ' }, climate: [28, 20, 26, 2200], bigha: 0.33 },
  { code: 'UP', name: 'Uttar Pradesh', local: { hi: 'उत्तर प्रदेश', kn: 'ಉತ್ತರ ಪ್ರದೇಶ' }, climate: [31, 17, 31, 990], bigha: 0.625 },
  { code: 'UK', name: 'Uttarakhand', local: { hi: 'उत्तराखंड', kn: 'ಉತ್ತರಾಖಂಡ' }, climate: [25, 12, 22, 1550], bigha: 0.2 },
  { code: 'WB', name: 'West Bengal', local: { hi: 'पश्चिम बंगाल', kn: 'ಪಶ್ಚಿಮ ಬಂಗಾಳ' }, climate: [29, 20, 29, 1750], bigha: 0.33 },
  { code: 'AN', name: 'Andaman and Nicobar Islands', local: { hi: 'अंडमान और निकोबार द्वीप समूह', kn: 'ಅಂಡಮಾನ್ ಮತ್ತು ನಿಕೋಬಾರ್ ದ್ವೀಪಗಳು' }, climate: [27, 26, 28, 3000], bigha: 0.625 },
  { code: 'CH', name: 'Chandigarh', local: { hi: 'चंडीगढ़', kn: 'ಚಂಡೀಗಢ' }, climate: [30, 15, 28, 1100], bigha: 0.2 },
  { code: 'DN', name: 'Dadra and Nagar Haveli and Daman and Diu', local: { hi: 'दादरा और नगर हवेली और दमन और दीव', kn: 'ದಾದ್ರಾ ಮತ್ತು ನಗರ ಹವೇಲಿ ಮತ್ತು ದಮನ್ ಮತ್ತು ದಿಯು' }, climate: [28, 24, 30, 2000], bigha: 0.4 },
  { code: 'DL', name: 'Delhi', local: { hi: 'दिल्ली', kn: 'ದೆಹಲಿ' }, climate: [31, 16, 31, 700], bigha: 0.2 },
  { code: 'JK', name: 'Jammu and Kashmir', local: { hi: 'जम्मू और कश्मीर', kn: 'ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರ' }, climate: [24, 8, 18, 1000], bigha: 0.2 },
  { code: 'LA', name: 'Ladakh', local: { hi: 'लद्दाख', kn: 'ಲಡಾಖ್' }, climate: [15, -5, 8, 100], bigha: 0.2 },
  { code: 'LD', name: 'Lakshadweep', local: { hi: 'लक्षद्वीप', kn: 'ಲಕ್ಷದ್ವೀಪ' }, climate: [28, 27, 29, 1600], bigha: 0.625 },
  { code: 'PY', name: 'Puducherry', local: { hi: 'पुडुचेरी', kn: 'ಪುದುಚೇರಿ' }, climate: [29, 26, 31, 1300], bigha: 0.625 },
];

export const stateByCode = (code: string) => STATES.find((s) => s.code === code);

/** Season month ranges (1-12) used to aggregate climate data. */
export const SEASON_MONTHS: Record<'kharif' | 'rabi' | 'zaid', number[]> = {
  kharif: [6, 7, 8, 9, 10],
  rabi: [11, 12, 1, 2, 3],
  zaid: [3, 4, 5, 6],
};
