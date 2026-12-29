export const EMAIL = 'devdayakarbonigala@gmail.com'
export const GITHUB = 'https://github.com/devdayakarbonigala'
export const LINKEDIN = 'https://www.linkedin.com/in/dev-dayakar-bonigala-0633b01b1/'

export const timeline = [
  { when: 'Aug 2023', what: 'Started B.Tech in AI and Machine Learning', detail: 'Acharya Nagarjuna University, Guntur.' },
  { when: 'Feb 2026', what: 'Founded DVOLT Advanced Systems', detail: 'Founder and core architect. I build and run ADRISHTA, and lead D-VOLT Enertech, an EV battery-swapping venture at pre-prototype stage.' },
  { when: '2026', what: 'iQOO Hackathon finalist, Hyderabad', detail: 'Built AI proctoring for ADRISHTA.' },
  { when: '2026', what: 'Top 40, Talent AP Mega Hackathon', detail: 'With SmartMask, as Team METIS.' },
  { when: '2026', what: 'Eureka! Zonal Rounds, E-Cell IIT Bombay', detail: 'Selected with ADRISHTA.' },
  { when: 'Nov 2026', what: 'Started BillBridge', detail: 'Final year project, in progress.' },
  { when: 'Apr 2027', what: 'Graduating', detail: 'Expected completion of the B.Tech.' },
]

export const skills = [
  ['Backend', 'Python, FastAPI, REST APIs, SQLAlchemy, Redis'],
  ['Data', 'PostgreSQL, SQL, SQLite, DynamoDB, Supabase'],
  ['AI', 'PyTorch, OCR, LLM evaluation, prompt optimization'],
  ['Cloud', 'AWS Lambda, API Gateway, DynamoDB, SAM, Azure'],
  ['Learning now', 'Kubernetes, through BillBridge'],
]

export const sites = [
  ['dvoltadvancedsystems.in', 'https://www.dvoltadvancedsystems.in/', 'Company site'],
  ['honeycareersolutions.in', 'https://honeycareersolutions.in/', 'Client site'],
  ['parnaexim.in', 'https://parnaexim.in/', 'Client B2B catalogue, in client review'],
]

// Sample values only. The masking rules match the role table in the SmartMask README.
export const maskRows = {
  admin: [['card_number', '4111 1111 1111 1111'], ['ssn', '900-12-3456'], ['balance', '48,200.00'], ['notes', 'Call on 555-0142']],
  support: [['card_number', '4111 **** **** 1111'], ['ssn', '***-**-3456'], ['balance', 'redacted'], ['notes', 'Call on [PHONE]']],
  analyst: [['card_number', 'h_7be2c91a40'], ['ssn', 'h_e05d3318fc'], ['balance', 'redacted'], ['notes', 'Call on [PHONE]']],
}
