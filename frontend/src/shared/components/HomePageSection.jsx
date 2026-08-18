import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import heroBg from '../../assets/img1.jpg';
import { 
  FaChartLine, 
  FaSeedling, 
  FaLandmark, 
  FaArrowRight, 
  FaTimes, 
  FaInfoCircle, 
  FaCheckCircle
} from 'react-icons/fa';

const AGRICULTURE_NEWS = [
  {
    "id": 1,
    "title": "Monsoon revival boosts Kharif crop sowing",
    "summary": "Improved monsoon rains have accelerated the sowing of rice, soybean, cotton, and maize across India.",
    "details": "After a weak start to the monsoon season, rainfall has improved significantly, allowing farmers to resume Kharif crop sowing. The total cultivated area has reached nearly 78.7 million hectares. Better rainfall is expected to improve crop production and stabilize food prices, although some regions still face rainfall shortages.",
    "category": "Kharif Season",
    "bgGradient": "from-emerald-500/10 via-teal-500/5 to-transparent",
    "badgeColor": "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
  },
  {
    "id": 2,
    "title": "Kharif sowing crosses 787 lakh hectares",
    "summary": "The total Kharif cultivation area has reached 787.37 lakh hectares.",
    "details": "According to the Ministry of Agriculture, Kharif sowing has expanded rapidly in recent weeks due to improved rainfall. Rice, pulses, oilseeds, and coarse cereals account for most of the cultivated area, supporting India's food security.",
    "category": "Crop Acreage",
    "bgGradient": "from-sky-500/10 via-blue-500/5 to-transparent",
    "badgeColor": "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
  },
  {
    "id": 3,
    "title": "India-UK trade agreement to benefit farmers",
    "summary": "The India-UK trade agreement is expected to create better export opportunities for agricultural products.",
    "details": "The new trade agreement aims to improve exports of Indian agricultural products and food items. Better international market access could increase farmers' income and encourage agricultural exports.",
    "category": "Trade & Export",
    "bgGradient": "from-amber-500/10 via-orange-500/5 to-transparent",
    "badgeColor": "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
  },
  {
    "id": 4,
    "title": "Government supports fruit growers under MIS",
    "summary": "Himachal Pradesh launches procurement scheme for mangoes, citrus, and apples.",
    "details": "The state government has approved the Market Intervention Scheme (MIS) to purchase selected fruits at assured prices, helping farmers avoid losses caused by market fluctuations.",
    "category": "Horticulture",
    "bgGradient": "from-rose-500/10 via-pink-500/5 to-transparent",
    "badgeColor": "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
  },
  {
    "id": 5,
    "title": "New dairy plant to increase farmer income",
    "summary": "Bihar starts a modern dairy processing plant in Nalanda.",
    "details": "The new curd and lassi processing facility will provide better milk procurement opportunities, improve dairy farmers' income, and create employment in the region.",
    "category": "Dairy & Livestock",
    "bgGradient": "from-indigo-500/10 via-violet-500/5 to-transparent",
    "badgeColor": "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
  },
  {
    "id": 6,
    "title": "Government reviews support for tobacco farmers",
    "summary": "Steps are being considered to protect FCV tobacco growers.",
    "details": "The Agriculture Ministry is evaluating measures to safeguard the interests of FCV tobacco farmers by improving market stability and ensuring better returns.",
    "category": "Policy & Support",
    "bgGradient": "from-purple-500/10 via-fuchsia-500/5 to-transparent",
    "badgeColor": "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
  },
  {
    "id": 7,
    "title": "ICAR develops climate-resilient crop varieties",
    "summary": "Hundreds of improved crop varieties have been introduced.",
    "details": "ICAR has developed 386 improved crop varieties, most of them climate-resilient, helping farmers tackle changing weather conditions while improving productivity.",
    "category": "Agri Tech & R&D",
    "bgGradient": "from-green-500/10 via-emerald-500/5 to-transparent",
    "badgeColor": "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
  },
  {
    "id": 8,
    "title": "Modern farm machinery reaches more farmers",
    "summary": "Over 21 lakh farmers have received agricultural machinery support.",
    "details": "Government schemes continue to promote farm mechanization by providing financial assistance for tractors, harvesters, and other equipment to improve productivity.",
    "category": "Mechanization",
    "bgGradient": "from-cyan-500/10 via-sky-500/5 to-transparent",
    "badgeColor": "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300"
  },
  {
    "id": 9,
    "title": "Government prepares for El Niño impact",
    "summary": "Weekly monitoring and contingency plans are in place.",
    "details": "Authorities are closely monitoring rainfall patterns and maintaining seed reserves to help farmers manage possible El Niño-related weather disruptions during the Kharif season.",
    "category": "Weather Alert",
    "bgGradient": "from-amber-500/10 via-yellow-500/5 to-transparent",
    "badgeColor": "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
  },
  {
    "id": 10,
    "title": "Biotechnology reforms discussed for agriculture",
    "summary": "Experts recommend balanced regulations for modern farming technologies.",
    "details": "Agricultural scientists and policymakers are discussing regulatory reforms to promote biotechnology and genome-edited crops while ensuring farmer safety and productivity.",
    "category": "Biotech Policy",
    "bgGradient": "from-emerald-500/10 via-lime-500/5 to-transparent",
    "badgeColor": "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
  }
];

const HomePageSection = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [showDiseaseModal, setShowDiseaseModal] = useState(false);
  const [showSchemeModal, setShowSchemeModal] = useState(false);
  const [expandedNewsId, setExpandedNewsId] = useState(null);

  const toggleNewsAccordion = (id) => {
    setExpandedNewsId(prevId => prevId === id ? null : id);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      {/* =========================================================
          1. HERO SECTION (With Image Overlay & Farmer Updates Grid)
         ========================================================= */}
      <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-emerald-500/20 bg-slate-900">
        {/* Background Image with Dark Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center transition-all duration-700 transform scale-105"
          style={{ backgroundImage: `url(${heroBg})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/85 to-slate-950/70 dark:from-slate-950/98 dark:via-slate-950/90 dark:to-slate-950/80 backdrop-blur-[2px]" />

        {/* Hero Banner Content */}
        <div className="relative z-10 p-6 sm:p-8 lg:p-12 space-y-8">
          {/* Welcome Text */}
          <div className="max-w-2xl space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-md">
              Namaste, <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300">{user?.name || 'Farmer'}!</span>
            </h1>
            <p className="text-lg sm:text-xl font-medium text-emerald-100/90">
              Welcome to <span className="font-extrabold text-white">FARMORA</span>
            </p>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Your all-in-one smart agriculture marketplace. Access real-time mandi prices, crop disease guides, direct buyer sales, and government scheme updates.
            </p>
          </div>

          {/* =========================================================
              2. LATEST FARMER UPDATES CARDS (Grid Layout)
             ========================================================= */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center space-x-2">
                <span>Latest Farmer Updates</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-[10px] text-emerald-200 font-normal">Daily Updated</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Card 1: Market Prices */}
              <div
                onClick={() => navigate('/market-prices')}
                className="group relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-white/20 dark:border-slate-800 shadow-lg hover:shadow-emerald-500/10 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex items-center space-x-3.5"
              >
                <div className="p-3 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:scale-110 transition-transform">
                  <FaChartLine className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    Mandi Prices Today
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Grains, Pulses & Oilseeds
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs group-hover:bg-emerald-500 group-hover:text-white transition-all">
                  <FaArrowRight className="w-3 h-3 -rotate-45 group-hover:rotate-0 transition-transform" />
                </div>
              </div>

              {/* Card 2: Crop Disease Alert */}
              <div
                onClick={() => setShowDiseaseModal(true)}
                className="group relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-white/20 dark:border-slate-800 shadow-lg hover:shadow-amber-500/10 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex items-center space-x-3.5"
              >
                <div className="p-3 bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 rounded-xl group-hover:scale-110 transition-transform">
                  <FaSeedling className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    Crop Disease Alert
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Wheat Rust & Pest Guide
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-amber-50 dark:bg-slate-800 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xs group-hover:bg-amber-500 group-hover:text-white transition-all">
                  <FaInfoCircle className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Card 3: Government Schemes */}
              <div
                onClick={() => setShowSchemeModal(true)}
                className="group relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-white/20 dark:border-slate-800 shadow-lg hover:shadow-indigo-500/10 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex items-center space-x-3.5"
              >
                <div className="p-3 bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 rounded-xl group-hover:scale-110 transition-transform">
                  <FaLandmark className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    Government Subsidy
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Drip Irrigation & Grants
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs group-hover:bg-indigo-500 group-hover:text-white transition-all">
                  <FaInfoCircle className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          3. LATEST AGRICULTURE NEWS SECTION (Accordion Cards)
         ========================================================= */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-slate-100 flex items-center space-x-3">
              <span className="w-3 h-8 bg-emerald-500 rounded-full inline-block" />
              <span>Latest Agriculture News</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Official updates on Kharif sowing, monsoon forecasts, ICAR research, and government agricultural policies.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-full self-start sm:self-center border border-emerald-200/50 dark:border-emerald-800/50">
            {AGRICULTURE_NEWS.length} News Reports
          </span>
        </div>

        {/* News Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {AGRICULTURE_NEWS.map((item) => {
            const isExpanded = expandedNewsId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => toggleNewsAccordion(item.id)}
                className={`group relative rounded-[16px] p-5 sm:p-6 transition-all duration-300 cursor-pointer border shadow-sm hover:shadow-xl hover:-translate-y-1.5 bg-gradient-to-br ${item.bgGradient} bg-white dark:bg-slate-900 ${
                  isExpanded 
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg' 
                    : 'border-emerald-500/20 hover:border-emerald-500/50'
                }`}
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 space-y-2">
                    {/* Category Badge & ID */}
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${item.badgeColor}`}>
                        {item.category}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        #{item.id}
                      </span>
                    </div>

                    {/* News Title */}
                    <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {item.title}
                    </h3>

                    {/* Summary */}
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  {/* Read More Arrow Icon (Rotates when expanded) */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isExpanded 
                      ? 'bg-emerald-500 text-white rotate-90 shadow-md shadow-emerald-500/30' 
                      : 'bg-emerald-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white'
                  }`}>
                    <FaArrowRight className="w-4 h-4 transition-transform" />
                  </div>
                </div>

                {/* Expanded Details Accordion */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-emerald-200/40 dark:border-slate-800/80 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border-l-4 border-emerald-500 text-slate-700 dark:text-slate-200 text-xs sm:text-sm leading-relaxed space-y-2">
                      <div className="flex items-center space-x-2 font-bold text-emerald-800 dark:text-emerald-300 text-xs uppercase tracking-wider">
                        <FaInfoCircle />
                        <span>Full Report Details</span>
                      </div>
                      <p>{item.details}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* =========================================================
          MODALS FOR DISEASE ALERT & GOVT SCHEMES
         ========================================================= */}

      {/* 1. CROP DISEASE ALERT MODAL */}
      {showDiseaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-6 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white/20 rounded-xl">
                  <FaSeedling className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black">Crop Disease Alert</h3>
                  <p className="text-xs text-amber-100">Wheat Rust Advisory & Action Plan</p>
                </div>
              </div>
              <button onClick={() => setShowDiseaseModal(false)} className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white">
                <FaTimes className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border-l-4 border-amber-500 rounded-r-xl space-y-1">
                <h4 className="font-bold text-amber-800 dark:text-amber-300">Yellow Rust Advisory (Puccinia striiformis)</h4>
                <p>Humid weather in northern plains increases risk of yellow rust in standing wheat crops.</p>
              </div>
              <h5 className="font-bold text-slate-900 dark:text-slate-100">Recommended Steps:</h5>
              <ul className="space-y-2">
                <li className="flex items-start space-x-2">
                  <FaCheckCircle className="text-emerald-500 mt-0.5 shrink-0" />
                  <span>Inspect fields for yellow stripe pustules on upper crop leaves daily.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FaCheckCircle className="text-emerald-500 mt-0.5 shrink-0" />
                  <span>Spray Propiconazole 25 EC @ 0.1% (1 ml per liter water) if yellow patches appear.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FaCheckCircle className="text-emerald-500 mt-0.5 shrink-0" />
                  <span>Avoid excess nitrogenous fertilizer application during damp humid periods.</span>
                </li>
              </ul>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-right">
              <button onClick={() => setShowDiseaseModal(false)} className="px-5 py-2 bg-amber-500 text-white font-bold rounded-xl text-xs">
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. GOVERNMENT SUBSIDY SCHEMES MODAL */}
      {showSchemeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-6 bg-gradient-to-r from-indigo-500 to-purple-600 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white/20 rounded-xl">
                  <FaLandmark className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black">Government Schemes</h3>
                  <p className="text-xs text-indigo-100">Drip Irrigation & Subsidies Guide</p>
                </div>
              </div>
              <button onClick={() => setShowSchemeModal(false)} className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white">
                <FaTimes className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 border-l-4 border-indigo-500 rounded-r-xl space-y-1">
                <h4 className="font-bold text-indigo-800 dark:text-indigo-300">PM Krishi Sinchayee Yojana (PMKSY)</h4>
                <p>Get up to 55% to 80% subsidy on micro-irrigation systems (Drip & Sprinkler) for small & marginal farmers.</p>
              </div>
              <h5 className="font-bold text-slate-900 dark:text-slate-100">Key Benefits:</h5>
              <ul className="space-y-2">
                <li className="flex items-start space-x-2">
                  <FaCheckCircle className="text-indigo-500 mt-0.5 shrink-0" />
                  <span>Reduces water consumption by up to 50% while boosting yield.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FaCheckCircle className="text-indigo-500 mt-0.5 shrink-0" />
                  <span>Direct Benefit Transfer (DBT) subsidy paid straight to farmer bank accounts.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FaCheckCircle className="text-indigo-500 mt-0.5 shrink-0" />
                  <span>Apply through your District Agriculture Officer (DAO) or state agri portal.</span>
                </li>
              </ul>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-right">
              <button onClick={() => setShowSchemeModal(false)} className="px-5 py-2 bg-indigo-500 text-white font-bold rounded-xl text-xs">
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePageSection;
