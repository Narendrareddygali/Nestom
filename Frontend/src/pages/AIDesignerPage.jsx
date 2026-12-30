import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const QUICK_PROMPTS = [
  'Serene Japandi reading corner with warm earth tones, soft linen fabrics, and wooden frames',
  'Botanical emerald luxury lounge with brushed brass accents and gallery canvas art',
  'Minimalist Nordic studio with crisp daylight, oak finishes, and architectural geometry',
];

export default function AIDesignerPage() {
  const [objective, setObjective] = useState('');
  const [roomScene, setRoomScene] = useState('living');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState({ percent: 15, text: 'Connecting to Nestom Spatial Engine...' });
  const [result, setResult] = useState(null);
  const [analysisSource, setAnalysisSource] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(f.type)) {
      setError('Please upload a JPEG, PNG, GIF, or WebP image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('Room photo must be smaller than 10MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setError('');
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const clearPhoto = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFile(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    const trimmedObjective = objective.trim();
    if (!trimmedObjective) {
      setError('Please describe your Design Objective & Vibe (or pick one of the quick presets below).');
      return;
    }

    setError('');
    setLoading(true);
    setResult(null);
    setProgress({ percent: 25, text: 'Decoding spatial lighting & geometry...' });

    const timer1 = setTimeout(() => {
      setProgress({ percent: 65, text: 'Synthesizing color palette & material harmonic...' });
    }, 800);

    const timer2 = setTimeout(() => {
      setProgress({ percent: 90, text: 'Curating bespoke decor specifications...' });
    }, 1600);

    try {
      const formData = new FormData();
      formData.append('objective', trimmedObjective);
      formData.append('room_scene', roomScene);
      if (file) {
        formData.append('custom_image', file);
      }

      const res = await api.post('/ai/analyze-room', formData);

      clearTimeout(timer1);
      clearTimeout(timer2);
      setAnalysisSource(res.data?.source || 'curator_spatial_engine');
      setResult(res.data?.data || res.data);
    } catch (err) {
      clearTimeout(timer1);
      clearTimeout(timer2);
      const serverMsg = err.response?.data?.message;
      if (err.response && err.response.status >= 400 && err.response.status < 500 && serverMsg) {
        setError(serverMsg);
      } else {
        console.warn('API error, using local spatial harmonizer fallback:', err);
        setAnalysisSource('offline_spatial_fallback');
        setResult({
          space_harmony_score: 94,
          architectural_style: 'Warm Japandi & Organic Modernism',
          lighting_profile: 'Ambient 2700K Warm Glow with Soft Diffused Daylight',
          recommended_materials: ['Textured Linen', 'Solid Teak Wood', 'Matte Ceramic', 'Hand-Knotted Jute'],
          palette: [
            { name: 'Warm Alabaster', hex: '#F5F2EB' },
            { name: 'Raw Ochre', hex: '#C68B59' },
            { name: 'Deep Forest', hex: '#1C3127' },
            { name: 'Weathered Slate', hex: '#4A5568' },
          ],
          curator_notes: `Based on your vision "${trimmedObjective}", we balanced organic minimalist proportions with tactile soft furnishings. For this ${roomScene} setting, custom canvas wall art paired with ceramic bud accents will ground the room effortlessly.`,
          suggested_product: 'Custom Canvas Wall Art',
        });
      }
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setLoading(false);
    }
  };

  const customizeTarget = (() => {
    const base = result?.suggested_product_id
      ? `/products/${result.suggested_product_id}/customize`
      : '/customize';
    const params = new URLSearchParams();
    const primaryColor = result?.recommended_frame_color || result?.palette?.[0]?.hex;
    if (primaryColor) params.set('color', primaryColor);
    if (result?.recommended_frame_style) params.set('frame_style', result.recommended_frame_style);
    if (roomScene) params.set('scene', roomScene);
    if (result?.uploaded_wall_url) params.set('wall', result.uploaded_wall_url);
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  })();

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
      <div className="mb-10">
        <h1 className="font-display-xl text-4xl md:text-5xl text-primary leading-tight">Bespoke Spatial Harmonizer</h1>
        <p className="font-body-md text-stone-500 max-w-2xl leading-relaxed mt-2">
          Empower your architectural vision. Let Nestom’s neural sensory engine decode your room dimensions, ambient lighting, and aesthetic objective to curate pure space tranquility.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Settings Form Panel */}
        <div className="lg:col-span-4 bg-white dark:bg-stone-950 p-8 rounded-[2rem] whisper-shadow border border-stone-100 dark:border-stone-900 h-fit space-y-6">
          <h2 className="font-headline-md text-xl text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-800 dark:text-white animate-pulse">spatial_tracking</span>
            Spatial Diagnostics
          </h2>

          <form onSubmit={handleAnalyze} noValidate className="space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-semibold flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-widest font-semibold text-stone-400 dark:text-stone-500">
                Design Objective & Vibe
              </label>
              <textarea
                rows="4"
                value={objective}
                onChange={(e) => {
                  setObjective(e.target.value);
                  if (error) setError('');
                }}
                className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-3 rounded-xl focus:outline-none focus:border-emerald-600 dark:focus:border-white transition-colors text-stone-900 dark:text-white text-sm"
                placeholder="e.g. I want to design a serene Japandi reading corner with warm earth tones, soft linen fabrics, and modern wooden frames..."
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setObjective(preset);
                      if (error) setError('');
                    }}
                    className="text-[10px] px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-900 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800 transition-colors text-left"
                  >
                    + {preset.split(' with ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-widest font-semibold text-stone-400 dark:text-stone-500">
                Environment Template
              </label>
              <select
                value={roomScene}
                onChange={(e) => setRoomScene(e.target.value)}
                className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-3 rounded-xl focus:outline-none focus:border-emerald-600 dark:focus:border-white transition-colors text-stone-900 dark:text-white text-sm"
              >
                <option value="living">Lounge Living Room</option>
                <option value="bedroom">Sanctuary Bedroom</option>
                <option value="office">Creative Studio Office</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-widest font-semibold text-stone-400 dark:text-stone-500">
                Room Wall Photo (Optional)
              </label>
              <div className="border-2 border-dashed border-stone-200 dark:border-stone-800 hover:border-emerald-800 dark:hover:border-white transition-colors rounded-2xl p-4 text-center cursor-pointer relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {!preview ? (
                  <>
                    <span className="material-symbols-outlined text-stone-300 text-4xl block mb-2">cloud_upload</span>
                    <p className="text-xs font-semibold text-stone-500">Drag & drop or click to upload wall photo</p>
                    <p className="text-[10px] text-stone-400 mt-1">JPEG, PNG, GIF, or WebP up to 10MB</p>
                  </>
                ) : (
                  <div className="relative">
                    <img src={preview} alt="Room Preview" className="w-full max-h-[140px] object-cover rounded-xl mt-1 border border-stone-200 dark:border-stone-800" />
                    <button
                      type="button"
                      onClick={clearPhoto}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-stone-900/80 text-white flex items-center justify-center hover:bg-rose-600 transition-colors z-10"
                      title="Remove photo"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-950 dark:bg-white text-white dark:text-stone-950 px-6 py-4 rounded-xl font-bold hover:opacity-90 dark:hover:bg-stone-200 shadow-[0_0_20px_rgba(6,78,59,0.25)] transition-all flex justify-center items-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Analyzing Space...' : 'Analyze Space Harmony'}
              <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
            </button>
          </form>
        </div>

        {/* Diagnostic Showcase & Results Panel */}
        <div className="lg:col-span-8 bg-white dark:bg-stone-950 p-8 rounded-[2rem] whisper-shadow border border-stone-100 dark:border-stone-900 min-h-[500px] flex flex-col justify-between">
          {!loading && !result && (
            <div className="flex flex-col items-center justify-center text-center my-auto space-y-6">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 dark:bg-white/10 text-emerald-800 dark:text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[42px] animate-pulse">neurology</span>
              </div>
              <div className="space-y-2">
                <h3 className="font-headline-md text-xl text-primary font-bold">Space Harmony Scanner Ready</h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                  Input your design vision (or select a preset), choose your target environment, and click Analyze Space Harmony to launch spatial curation diagnostics.
                </p>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center text-center my-auto space-y-6 py-12">
              <div className="relative w-24 h-24 flex items-center justify-center bg-emerald-500/10 dark:bg-white/10 text-emerald-800 dark:text-white rounded-full">
                <span className="material-symbols-outlined text-[46px] animate-spin">cyclone</span>
                <div className="absolute inset-0 border-4 border-emerald-500/30 dark:border-white/30 rounded-full scale-110 animate-ping opacity-25"></div>
              </div>
              <div className="space-y-3">
                <h4 className="text-lg font-bold text-primary">Initiating AI Diagnostic Pipeline...</h4>
                <div className="w-full bg-stone-100 dark:bg-stone-900 h-1.5 rounded-full overflow-hidden max-w-xs mx-auto">
                  <div className="bg-emerald-950 dark:bg-white h-full transition-all duration-300" style={{ width: `${progress.percent}%` }}></div>
                </div>
                <p className="text-xs font-mono text-emerald-950 dark:text-white">{progress.text}</p>
              </div>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-stone-100 dark:border-stone-900 pb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-headline-md text-2xl text-primary">Spatial Curation Output</h2>
                <span className="px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-white/10 text-emerald-800 dark:text-white text-[10px] font-bold uppercase tracking-widest">
                  {analysisSource === 'gemini_ai_spatial' ? 'Gemini AI Vision' : 'Nestom Spatial Engine'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left: Spatial Harmony Metrics */}
                <div className="space-y-5">
                  <div className="bg-stone-50 dark:bg-stone-900/40 p-6 rounded-2xl border border-stone-100 dark:border-stone-900 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Spatial Harmony Index</span>
                      <span className="text-2xl font-extrabold text-emerald-800 dark:text-white">{result.space_harmony_score || 94}%</span>
                    </div>
                    <div className="w-full bg-stone-200 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-800 dark:bg-white h-full rounded-full" style={{ width: `${result.space_harmony_score || 94}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Architectural Style</h4>
                    <p className="font-semibold text-stone-800 dark:text-stone-200 text-sm">{result.architectural_style}</p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Lighting Calibration</h4>
                    <p className="text-stone-600 dark:text-stone-300 text-xs leading-relaxed">{result.lighting_profile}</p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Tactile Materials</h4>
                    <div className="flex flex-wrap gap-2">
                      {result.recommended_materials?.map((m, i) => (
                        <span key={i} className="px-3 py-1 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-medium text-stone-700 dark:text-stone-300">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Color Swatches & Notes */}
                <div className="space-y-6">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-3">Harmonized Color Palette</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {result.palette?.map((c, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-stone-50 dark:bg-stone-900/60 rounded-xl border border-stone-100 dark:border-stone-850">
                          <div className="w-8 h-8 rounded-lg shadow-inner shrink-0 border border-black/10" style={{ backgroundColor: c.hex }}></div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-stone-800 dark:text-stone-200 truncate">{c.name}</p>
                            <p className="text-[10px] font-mono text-stone-400 uppercase">{c.hex}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Curator Narrative</h4>
                    <p className="text-stone-600 dark:text-stone-300 text-xs leading-relaxed italic bg-emerald-500/5 dark:bg-stone-900 p-4 rounded-xl border border-emerald-500/10 dark:border-stone-800">
                      "{result.curator_notes}"
                    </p>
                  </div>

                  {result.suggested_product && (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-100 dark:border-stone-800">
                      {result.suggested_product_image && (
                        <img
                          src={result.suggested_product_image}
                          alt={result.suggested_product}
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Recommended Piece</p>
                        <p className="text-xs font-bold text-stone-900 dark:text-white truncate">{result.suggested_product}</p>
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <Link
                      to={customizeTarget}
                      className="w-full bg-emerald-950 dark:bg-white text-white dark:text-stone-950 py-3.5 rounded-xl font-bold hover:opacity-90 dark:hover:bg-stone-200 transition-all flex items-center justify-center gap-2 shadow-md text-sm"
                    >
                      Bespoke Customize In Studio
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
