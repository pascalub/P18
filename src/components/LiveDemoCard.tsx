/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Clock, HelpCircle, Utensils, CheckCircle2, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function LiveDemoCard() {
  const sampleDishes = [
    {
      id: "salmon",
      name: "Tuscan Pan-Seared Garlic Salmon",
      desc: "Warm flaky pan-seared salmon paired with sautéed garlic cloves, baby spinach, and fresh tomatoes in a silky reduction sauce.",
      image: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop",
      time: "20 Mins",
      cals: "390 kcal",
      has: ["Salmon Fillets", "Garlic", "Spinach", "Tomatoes"],
      missing: ["Cream", "White Wine"],
      tip: "No salmon? Flaky white fish or firm tofu works beautifully with this exact same skillet sauce framework."
    },
    {
      id: "pasta",
      name: "Rustic Tomato Garlic Fusilli",
      desc: "Hand-tossed spiral pasta tossed with simmered baby vine tomatoes, crushed garlic, chopped spinach, and cold-pressed extra virgin olive oil.",
      image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=600&auto=format&fit=crop",
      time: "15 Mins",
      cals: "420 kcal",
      has: ["Fusilli Pasta", "Garlic", "Spinach", "Tomatoes"],
      missing: ["Olive Oil", "Parmesan Cheese"],
      tip: "If you don't have fresh spinach, frozen spinach (thoroughly squeezed of water) or chopped baby kale provides the same delicious earthy bite."
    },
    {
      id: "taco",
      name: "Cilantro Lime Garlic Chicken Tacos",
      desc: "Zesty seared chicken breast cubes seasoned with minced fresh garlic and lime, served in warm charred tortillas with a bed of fresh greens.",
      image: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?q=80&w=600&auto=format&fit=crop",
      time: "25 Mins",
      cals: "340 kcal",
      has: ["Chicken Breast", "Garlic", "Lime"],
      missing: ["Tortillas", "Avocado", "Cilantro"],
      tip: "If you don't have fresh limes, a splash of apple cider vinegar or lemon juice adds that perfect bright tang to tenderize the chicken."
    }
  ];

  const [activeDish, setActiveDish] = useState(sampleDishes[0]);

  return (
    <section id="demo-section" className="py-20 bg-white border-b border-[#ebdcd0]">
      <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left Column: Interactive Copy */}
        <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#c85a3c]">Interactive Preview</span>
          <h2 className="text-3xl md:text-4xl font-black text-[#4d3d37] tracking-tight leading-tight">
            See exactly what <br />Chef P18 creates
          </h2>
          <p className="text-sm text-[#7a6e67] leading-relaxed max-w-lg mx-auto lg:mx-0">
            Tap the dishes below to see how P18 maps your on-hand ingredients, lists what you need, and generates custom substitution tips automatically.
          </p>

          {/* Selector Tabs */}
          <div className="flex flex-col sm:flex-row gap-2 max-w-sm mx-auto lg:mx-0">
            {sampleDishes.map((dish) => (
              <button
                key={dish.id}
                onClick={() => setActiveDish(dish)}
                className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition-all text-center ${
                  activeDish.id === dish.id
                    ? "bg-[#c85a3c] border-[#c85a3c] text-white shadow-sm"
                    : "bg-[#faf6f0] border-[#ebdcd0] text-[#7a6e67] hover:border-[#c85a3c]"
                }`}
              >
                {dish.id === "salmon" && "🐟 Salmon Bowl"}
                {dish.id === "pasta" && "🍝 Garlic Fusilli"}
                {dish.id === "taco" && "🌮 Chicken Tacos"}
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Beautiful Live Demo Recipe Card */}
        <div className="lg:col-span-7 flex justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeDish.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-3xl overflow-hidden shadow-xl shadow-[#4d3d37]/5 border border-[#ebdcd0] w-full max-w-lg flex flex-col md:flex-row"
            >
              {/* Image Header on left */}
              <div className="md:w-1/2 h-56 md:h-auto relative bg-stone-100">
                <img
                  src={activeDish.image}
                  alt={activeDish.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] font-black text-[#4d3d37] shadow-sm flex items-center space-x-1">
                  <Clock className="h-3 w-3 text-[#c85a3c]" />
                  <span>{activeDish.time}</span>
                </div>
              </div>

              {/* Contents on right */}
              <div className="p-6 md:w-1/2 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2 gap-2">
                    <h3 className="font-extrabold text-base text-[#4d3d37] leading-tight">
                      {activeDish.name}
                    </h3>
                    <span className="bg-[#f5ebe0] text-[#7a6e67] text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 border border-[#ebdcd0]">
                      {activeDish.cals}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#7a6e67] leading-relaxed mb-4">
                    {activeDish.desc}
                  </p>

                  {/* Ingredient checklist */}
                  <div className="space-y-1.5 mb-4">
                    <span className="block text-[9px] font-bold text-[#a49a94] uppercase tracking-wide">Ingredients on Hand</span>
                    <div className="flex flex-wrap gap-1">
                      {activeDish.has.map((item) => (
                        <span key={item} className="bg-[#ebeee6] text-[#5c6e53] text-[9px] font-bold px-2 py-0.5 rounded flex items-center space-x-0.5">
                          <span>✓</span>
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>

                    <span className="block text-[9px] font-bold text-[#a49a94] uppercase tracking-wide pt-1">Needs Shopping</span>
                    <div className="flex flex-wrap gap-1">
                      {activeDish.missing.map((item) => (
                        <span key={item} className="bg-amber-50 text-amber-700 text-[9px] font-bold px-2 py-0.5 rounded border border-amber-200">
                          + {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Substitution Tip */}
                <div className="pt-3 border-t border-[#f5ebe0] bg-[#faf6f0] p-3 rounded-2xl border border-[#ebdcd0]">
                  <span className="text-[9px] font-bold text-[#4d3d37] uppercase tracking-wide flex items-center mb-1">
                    <HelpCircle className="h-3 w-3 text-[#7a8a72] mr-1" /> Substitution tip
                  </span>
                  <p className="text-[10px] text-[#7a6e67] leading-relaxed italic">
                    "{activeDish.tip}"
                  </p>
                </div>

              </div>
            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </section>
  );
}
