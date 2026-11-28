-- Initial school catalog. After this migration all edits are made in D1.
CREATE TABLE faculty (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, image TEXT NOT NULL,
  subject TEXT NOT NULL, experience INTEGER NOT NULL, languages TEXT NOT NULL,
  about TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE courses (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL,
  faculty_id TEXT REFERENCES faculty(id), details TEXT NOT NULL CHECK(json_valid(details)),
  is_demo INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX faculty_courses ON courses(faculty_id);

INSERT INTO faculty(id,name,image,subject,experience,languages,about) VALUES
('110','Muhammad Waqas Jamil','male','Arabic Teacher',9,'Arabic, English','An experienced Arabic educator focused on clear foundations, confident communication and meaningful engagement with the language.'),
('111','Qari Muhammad Asif Zubair','male','Arabic Teacher',18,'Arabic, English','A senior language educator bringing extensive teaching experience and a patient, structured approach to student development.'),
('128','Abdullah Farooq','male','English Teacher',7,'Arabic, English','An English instructor supporting learners in language foundations, communication and academic confidence.'),
('129','Safaa Ali Feroze','female','Seerah Studies Teacher',20,'Arabic, English','An experienced educator and academic leader with a master’s degree in Education from the University of East London and an MPhil in Educational Leadership. She creates engaging learning experiences that nurture academic growth and character development.'),
('131','Ahsan Gillani','male','Life Skills & Character Development',20,'Arabic, English','A character-development mentor helping learners connect values with emotional intelligence, decision-making and daily life.'),
('134','Warda Umer','female','Life Skills & Character Development',4,'Arabic, English','A thoughtful educator focused on practical life skills, reflective learning and strong character.'),
('135','Ammara Rauf','female','Life Skills & Character Development',11,'Arabic, English','An experienced instructor supporting students in self-awareness, communication and values-led personal growth.'),
('142','Mashood Rehman','male','Computer Science Teacher',10,'Arabic, English','A computer science educator connecting technical concepts with practical problem-solving and project-based learning.'),
('143','Usama Ali','male','Biology Teacher',10,'Arabic, English','A biology educator committed to concept clarity, curiosity and outcome-based science learning.'),
('149','Nimra Asghar','female','Computer Science',4,'English','A computer science instructor helping learners develop useful digital and technical capabilities.');

INSERT INTO courses(id,position,details)
SELECT value->>'$.id', key, json_remove(value,'$.id') FROM json_each('[
  {
    "id": "223",
    "title": "Seerah & Case Studies",
    "age": "Ages 15–23",
    "category": "Islamic Studies",
    "level": "Advanced",
    "duration": "1 year",
    "lesson": "60 min",
    "language": "English",
    "price": "5,999",
    "featured": true,
    "open": true,
    "sessions": "208 lectures · 104 Makki + 104 Madani",
    "books": [
      "Muhammad by Martin Lings",
      "The Sealed Nectar by Safi-ur-Rahman al-Mubarakpuri",
      "In the Footsteps of the Prophet by Tariq Ramadan",
      "Ash-Shifa by Qadi Iyad",
      "Shama’il Tirmidhi",
      "Purification of the Heart by Hamza Yusuf"
    ],
    "schedule": [
      {
        "days": [
          2,
          3
        ],
        "from": "17:30",
        "to": "19:30"
      },
      {
        "days": [
          2,
          3
        ],
        "from": "10:00",
        "to": "11:00"
      }
    ],
    "description": "A reflective, thematic study of the life of the Prophet ﷺ that connects divine guidance with leadership, character and everyday choices.",
    "overview": "A mission-oriented study nurturing deep love for the Prophet Muhammad ﷺ while linking the events of Seerah with divine guidance, leadership methodology and transformative reform.",
    "modules": [
      "Introduction, definition and objectives of learning Seerah",
      "Arabia before Islam: political, social and religious conditions",
      "Birth, lineage, early life and the beginning of revelation",
      "Private and public Da‘wah, opposition and early persecution",
      "The boycott, Year of Sorrow, Ta’if, Isra and Mi‘raj",
      "Hijrah, brotherhood and the Constitution of Madinah",
      "Badr, Uhud, Khandaq and lessons in leadership",
      "Hudaybiyyah, Conquest of Makkah and Farewell Hajj",
      "Case studies, reflection and contemporary application"
    ]
  },
  {
    "id": "221",
    "title": "Nazra Quran Majeed",
    "category": "Quran",
    "level": "Beginner",
    "duration": "6 months",
    "lesson": "50 min",
    "language": "English / Urdu",
    "price": "5,999",
    "featured": true,
    "open": true,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "from": "16:00",
        "to": "16:50"
      },
      {
        "days": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "from": "17:00",
        "to": "17:50"
      },
      {
        "days": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "from": "18:00",
        "to": "18:50"
      },
      {
        "days": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "from": "19:00",
        "to": "19:50"
      },
      {
        "days": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "from": "20:00",
        "to": "20:50"
      }
    ],
    "description": "Develop confident, correct Quranic recitation through guided practice in Tajweed, Makharij, pronunciation and fluency.",
    "overview": "A comprehensive 6-month program of 120 guided sessions designed to develop accurate, fluent and beautiful Quranic recitation in a supportive Islamic environment.",
    "modules": [
      "Arabic letters and correct articulation points",
      "Foundations of Makharij and pronunciation",
      "Essential rules of Tajweed",
      "Guided Quran recitation practice",
      "Fluency and confidence building",
      "Individual correction and progress support"
    ]
  },
  {
    "id": "208",
    "title": "Arabic for Professionals",
    "category": "Arabic Language",
    "level": "Beginner",
    "duration": "1 year 6 months",
    "lesson": "50 min",
    "language": "Arabic",
    "price": "2,999",
    "featured": true,
    "open": true,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "19:20",
        "to": "20:10"
      }
    ],
    "description": "Build practical Arabic for the workplace, academic settings, professional dialogue, presentations and confident communication.",
    "overview": "A structured pathway to professional Arabic communication for the workplace, higher education, formal writing and confident spoken interaction.",
    "modules": [
      "Workplace and academic vocabulary",
      "Email writing and professional dialogue",
      "Advanced sentence construction",
      "Grammar: tenses, pronouns and cases",
      "Reading articles and reports",
      "Presentations and spoken fluency"
    ]
  },
  {
    "id": "292",
    "title": "Software Quality Assurance",
    "category": "STEM",
    "level": "Beginner",
    "duration": "4 months",
    "lesson": "40 min",
    "language": "English",
    "price": "1,000",
    "open": true,
    "schedule": [
      {
        "days": [
          1,
          2
        ],
        "from": "16:05",
        "to": "16:45"
      }
    ],
    "description": "Learn manual testing, test-case design, bug reporting and essential quality-assurance tools through hands-on projects.",
    "overview": "Practical knowledge of Software Quality Assurance and software testing, including real-world testing processes and commonly used quality-assurance tools.",
    "modules": [
      "Manual testing concepts and quality foundations",
      "Test scenarios and test-case creation",
      "Bug reporting and defect life cycle",
      "Functional and regression testing",
      "Basic application-interface testing with Postman",
      "Project workflow and Jira fundamentals"
    ]
  },
  {
    "id": "291",
    "title": "Data Science Foundations",
    "category": "STEM",
    "level": "Beginner",
    "duration": "5 months",
    "lesson": "30 min",
    "language": "English",
    "price": "1,000",
    "open": true,
    "schedule": [
      {
        "days": [
          1
        ],
        "from": "12:15",
        "to": "12:45"
      }
    ],
    "description": "Gain practical skills in data analysis, visualization, statistics and the foundations of machine learning.",
    "overview": "Learn to collect, clean, analyze and interpret data through practical exercises and real-world examples that support data-driven decision-making.",
    "modules": [
      "Data collection and cleaning",
      "Python programming foundations",
      "Statistical analysis",
      "Data visualization and storytelling",
      "Interpreting real-world datasets",
      "Introduction to machine learning"
    ]
  },
  {
    "id": "224",
    "title": "Tarbiyah for Kids",
    "age": "Ages 7–13",
    "category": "Tarbiyah",
    "level": "Beginner",
    "duration": "2 months",
    "lesson": "60 min",
    "language": "English / Urdu",
    "price": "5,999",
    "featured": true,
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3
        ],
        "from": "11:00",
        "to": "11:50"
      }
    ],
    "description": "A nurturing journey rooted in timeless principles, helping young hearts grow in knowledge, character and spirituality.",
    "overview": "Inspired by the educational vision of Al-Ghazali, this online journey balances knowledge, character and spirituality through stories, activities and reflection.",
    "modules": [
      "Knowing and loving Allah",
      "Love of the Prophet ﷺ",
      "Truthfulness, respect and kindness",
      "Patience and emotional development",
      "Salah, Quran and daily worship",
      "Building a strong Islamic identity"
    ]
  },
  {
    "id": "226",
    "title": "Seerat un Nabi",
    "category": "Islamic Studies",
    "level": "Beginner",
    "duration": "1 year",
    "lesson": "60 min",
    "language": "English",
    "price": "5,999",
    "featured": true,
    "open": false,
    "sessions": "208 lectures · 104 Makki + 104 Madani",
    "books": [
      "Muhammad by Martin Lings",
      "The Sealed Nectar by Safi-ur-Rahman al-Mubarakpuri",
      "In the Footsteps of the Prophet by Tariq Ramadan",
      "Ash-Shifa by Qadi Iyad",
      "Shama’il Tirmidhi",
      "Purification of the Heart by Hamza Yusuf"
    ],
    "schedule": [
      {
        "days": [
          2,
          3,
          6
        ],
        "from": "22:20",
        "to": "23:20"
      }
    ],
    "description": "Explore the Makki and Madani periods through a mission-oriented study of Prophetic character, leadership and reform.",
    "overview": "A 208-lecture journey through the Makki and Madani periods, connecting historical events to divine guidance, values, identity and contemporary challenges.",
    "modules": [
      "Purpose and importance of studying Seerah",
      "The Makki period: revelation, mission and resilience",
      "Ta’if, Isra and Mi‘raj, and the Pledges of Aqabah",
      "Hijrah and establishment of the Madinan community",
      "Major events and battles of the Madani period",
      "Prophetic mercy, justice, humility and teaching",
      "Hudaybiyyah, Conquest of Makkah and Farewell Hajj"
    ]
  },
  {
    "id": "219",
    "title": "Islamiat",
    "category": "Islamic Studies",
    "level": "Beginner",
    "duration": "3 months",
    "lesson": "40 min",
    "language": "Urdu",
    "price": "5,999",
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "08:00",
        "to": "08:40"
      }
    ],
    "description": "Grade-wise concept mapping, individual concept-clearing sessions and focused learning rooted in Islamic values.",
    "overview": "Grade-specific Islamic Studies aligned with student learning outcomes, targeted assessment and individual concept-clearance support.",
    "modules": [
      "Aqeedah essentials",
      "Seerah and stories of the Prophets",
      "Fiqh: cleanliness, Salah and daily rulings",
      "Quranic Studies and Tafsir basics",
      "Islamic character building",
      "Contemporary Islamic ethics"
    ]
  },
  {
    "id": "218",
    "title": "Urdu",
    "category": "Languages",
    "level": "Beginner",
    "duration": "3 months",
    "lesson": "40 min",
    "language": "Urdu",
    "price": "5,999",
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "10:40",
        "to": "11:20"
      }
    ],
    "description": "Build confident reading, writing and expression through guided, outcome-based Urdu language instruction.",
    "overview": "A grade-wise reading and writing program with embedded learning outcomes, concept-clearance sessions and targeted improvement plans.",
    "modules": [
      "Grammar: Tashkeel, Jumla, Fa‘il and Ism",
      "Reading comprehension",
      "Creative writing",
      "Essays and applications",
      "Poetry and prose study",
      "Vocabulary enhancement"
    ]
  },
  {
    "id": "217",
    "title": "Biology",
    "category": "STEM",
    "level": "Beginner",
    "duration": "3 months",
    "lesson": "40 min",
    "language": "English",
    "price": "5,999",
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "09:50",
        "to": "10:30"
      }
    ],
    "description": "Grade-wise Biology with learning-outcome-based teaching, concept-clearance sessions and targeted assessment plans.",
    "overview": "A grade-specific Biology program designed around clear learning outcomes, individual support and concept mastery.",
    "modules": [
      "Cell structure and function",
      "Human organ systems",
      "Plants and ecosystems",
      "Genetics",
      "Microorganisms and health",
      "Evolution and biodiversity"
    ]
  },
  {
    "id": "216",
    "title": "Chemistry",
    "category": "STEM",
    "level": "Beginner",
    "duration": "3 months",
    "lesson": "40 min",
    "language": "English",
    "price": "5,999",
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "09:00",
        "to": "09:40"
      }
    ],
    "description": "Learn Chemistry through grade-wise concept progression and student learning outcomes.",
    "overview": "A concept-focused Chemistry program with individual clarification, regular assessment and grade-specific progression.",
    "modules": [
      "Structure of the atom",
      "Periodic table and trends",
      "Chemical bonding",
      "States of matter",
      "Reactions and stoichiometry",
      "Acids, bases and salts"
    ]
  },
  {
    "id": "215",
    "title": "Physics",
    "category": "STEM",
    "level": "Beginner",
    "duration": "3 months",
    "lesson": "40 min",
    "language": "English",
    "price": "5,999",
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "08:00",
        "to": "08:40"
      }
    ],
    "description": "Master grade-appropriate Physics concepts through outcome-based instruction and focused support.",
    "overview": "A three-month Physics pathway combining concept mapping, learning-outcome-based teaching and targeted improvement.",
    "modules": [
      "Measurements and units",
      "Forces and motion",
      "Energy, work and power",
      "Waves, light and sound",
      "Electricity and magnetism",
      "Introduction to modern physics"
    ]
  },
  {
    "id": "214",
    "title": "Mathematics",
    "age": "Grade-wise / Concept-based",
    "category": "STEM",
    "level": "Beginner",
    "duration": "3 months",
    "lesson": "40 min",
    "language": "English",
    "price": "5,999",
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "08:00",
        "to": "08:40"
      }
    ],
    "description": "Build genuine mathematical understanding with grade-level concepts, logic and guided practice.",
    "overview": "A fully grade-aligned Mathematics program that develops concept mastery, reasoning and exam readiness.",
    "modules": [
      "Numbers and operations",
      "Algebra basics",
      "Geometry and measurement",
      "Fractions, decimals and percentages",
      "Word problems and logical reasoning",
      "Exam practice and concept mastery"
    ]
  },
  {
    "id": "213",
    "title": "English Language",
    "age": "Foundation to Advanced",
    "category": "Languages",
    "level": "Beginner",
    "duration": "Flexible",
    "lesson": "40 min",
    "language": "English",
    "price": "5,999",
    "open": false,
    "schedule": [],
    "description": "Develop grammar, vocabulary, reading, writing, pronunciation and confident public speaking.",
    "overview": "A grade-wise, learning-outcome-based English curriculum moving from essential language foundations to confident expression.",
    "modules": [
      "Grammar essentials",
      "Vocabulary building",
      "Reading comprehension",
      "Creative and academic writing",
      "Spoken English and pronunciation",
      "Confidence building and public speaking"
    ]
  },
  {
    "id": "212",
    "title": "Seerah & Case Studies",
    "age": "Ages 10–15",
    "category": "Islamic Studies",
    "level": "Advanced",
    "duration": "1 year",
    "lesson": "60 min",
    "language": "English",
    "price": "5,999",
    "featured": true,
    "open": false,
    "sessions": "208 lectures · 104 Makki + 104 Madani",
    "books": [
      "Muhammad by Martin Lings",
      "The Sealed Nectar by Safi-ur-Rahman al-Mubarakpuri",
      "In the Footsteps of the Prophet by Tariq Ramadan"
    ],
    "schedule": [
      {
        "days": [
          1
        ],
        "from": "17:00",
        "to": "18:00"
      }
    ],
    "description": "A reflective Seerah journey designed especially for learners aged 10–15.",
    "overview": "A 208-lecture thematic and mission-oriented study connecting the Makki and Madani periods with moral choices, identity and leadership.",
    "modules": [
      "Introduction and objectives of Seerah",
      "Arabia before Islam",
      "Revelation and the early call",
      "Persecution, patience and resilience",
      "Isra, Mi‘raj and preparation for Hijrah",
      "The Madinan community and major events",
      "Prophetic character and contemporary case studies"
    ]
  },
  {
    "id": "207",
    "title": "Arabic Foundation Course",
    "category": "Arabic Language",
    "level": "Beginner",
    "duration": "4 months",
    "lesson": "50 min",
    "language": "Arabic",
    "price": "5,999",
    "featured": true,
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4
        ],
        "from": "18:00",
        "to": "18:50"
      }
    ],
    "description": "Start Arabic with correct pronunciation, practical vocabulary and simple conversation.",
    "overview": "A structured foundation in Arabic reading, vocabulary, grammar and everyday communication.",
    "modules": [
      "Arabic alphabets and pronunciation",
      "Basic daily-life vocabulary",
      "Simple sentence structure",
      "Grammar: nouns, verbs, gender and numbers",
      "Reading short texts",
      "Basic conversational Arabic"
    ]
  },
  {
    "id": "204",
    "title": "Arabic for Young Minds",
    "category": "Arabic Language",
    "level": "Beginner",
    "duration": "1 year",
    "lesson": "50 min",
    "language": "Arabic",
    "price": "5,999",
    "featured": true,
    "open": false,
    "schedule": [
      {
        "days": [
          1,
          2,
          3,
          4,
          5
        ],
        "from": "21:00",
        "to": "21:50"
      }
    ],
    "description": "A year-long Arabic pathway for young learners, from vocabulary to spoken fluency.",
    "overview": "An age-friendly Arabic program developing vocabulary, grammar, reading, professional dialogue and presentation confidence.",
    "modules": [
      "Workplace and academic vocabulary",
      "Email writing and professional dialogue",
      "Advanced sentence construction",
      "Grammar: tenses, pronouns and cases",
      "Reading articles and reports",
      "Presentations and spoken fluency"
    ]
  },
  {
    "id": "200",
    "title": "Quranic Tafseer",
    "age": "Understanding the Holy Quran",
    "category": "Quran",
    "level": "Advanced",
    "duration": "1 year 3 months",
    "lesson": "60 min",
    "language": "English",
    "price": "5,999",
    "featured": true,
    "open": false,
    "schedule": [
      {
        "days": [
          2,
          4
        ],
        "from": "12:00",
        "to": "13:00"
      }
    ],
    "description": "Develop a deeper understanding of the Holy Quran and its guidance for everyday life.",
    "overview": "A guided Quranic understanding program connecting Tafseer with self-discipline, character, communication and real-life choices.",
    "modules": [
      "Self-discipline and time management",
      "Manners, Akhlaaq and social etiquette",
      "Communication skills",
      "Emotional intelligence",
      "Islamic decision-making",
      "Real-life scenarios and case studies"
    ]
  }
]');

-- Illustrative assignments for the school preview, not evidence of an active class.
UPDATE courses SET details=json_set(details,'$.pathway','School Subjects') WHERE id IN ('219','218','217','216','215','214','213');
UPDATE courses SET details=json_set(details,'$.pathway','Professional Skills') WHERE id IN ('292','291');
UPDATE courses SET faculty_id=CASE id
  WHEN '223' THEN '129' WHEN '221' THEN '111' WHEN '208' THEN '110'
  WHEN '292' THEN '142' WHEN '291' THEN '149' WHEN '213' THEN '128'
  WHEN '217' THEN '143' WHEN '224' THEN '134' WHEN '212' THEN '129' END;

INSERT INTO faculty(id,name,image,subject,experience,languages,about,is_demo)
VALUES ('school-demo','Demo Teacher','male','School walkthrough',0,'English','A practice identity for the private school walkthrough.',1);
INSERT INTO courses(id,position,faculty_id,details,is_demo) VALUES ('school-demo',99,'school-demo',
  '{"title":"School walkthrough","age":"Practice class","price":"0","open":true,"schedule":[],"description":"A private rehearsal for the school presentation."}',1);
