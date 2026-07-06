/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with User-Agent header for telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// A curation of high-quality Unsplash top-down food photography for specific categories
const foodImageMap: { [key: string]: string } = {
  pasta: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=1000&auto=format&fit=crop",
  chicken_hash: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?q=80&w=1000&auto=format&fit=crop",
  chicken_breast: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=1000&auto=format&fit=crop",
  roasted_chicken: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?q=80&w=1000&auto=format&fit=crop",
  chicken_wings: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?q=80&w=1000&auto=format&fit=crop",
  beef_rice_bowl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1000&auto=format&fit=crop",
  croquettes: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?q=80&w=1000&auto=format&fit=crop",
  steak: "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1000&auto=format&fit=crop",
  salmon: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=1000&auto=format&fit=crop",
  baked_salmon: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=1000&auto=format&fit=crop",
  salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1000&auto=format&fit=crop",
  soup: "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1000&auto=format&fit=crop",
  stew: "https://images.unsplash.com/photo-1547592165-e1d17fed6005?q=80&w=1000&auto=format&fit=crop",
  curry: "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?q=80&w=1000&auto=format&fit=crop",
  tacos: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?q=80&w=1000&auto=format&fit=crop",
  pizza: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1000&auto=format&fit=crop",
  breakfast: "https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=1000&auto=format&fit=crop",
  fried_rice: "https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1000&auto=format&fit=crop",
  veggie_stirfry: "https://images.unsplash.com/photo-1540420773420-3366772f4999?q=80&w=1000&auto=format&fit=crop",
  roasted_potatoes: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?q=80&w=1000&auto=format&fit=crop",
  scrambled_eggs: "https://images.unsplash.com/photo-1494597564530-871f2b93ac55?q=80&w=1000&auto=format&fit=crop",
  avocado_toast: "https://images.unsplash.com/photo-1541532713592-79a0317b6b77?q=80&w=1000&auto=format&fit=crop",
  loaded_fries: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=1000&auto=format&fit=crop",
  burger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1000&auto=format&fit=crop",
  pancakes: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?q=80&w=1000&auto=format&fit=crop",
  waffles: "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?q=80&w=1000&auto=format&fit=crop",
  shrimp_seafood: "https://images.unsplash.com/photo-1559737605-de6a0555f2f1?q=80&w=1000&auto=format&fit=crop",
  ramen: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?q=80&w=1000&auto=format&fit=crop",
  pork_chops: "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1000&auto=format&fit=crop",
  lamb_chops: "https://images.unsplash.com/photo-1602489114220-40e980f83656?q=80&w=1000&auto=format&fit=crop",
  grilled_cheese: "https://images.unsplash.com/photo-1528736235302-52922df5c122?q=80&w=1000&auto=format&fit=crop",
  dessert: "https://images.unsplash.com/photo-1551024601-bec78aea704b?q=80&w=1000&auto=format&fit=crop",
  fruit_parfait: "https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=1000&auto=format&fit=crop",
  chocolate_cake: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1000&auto=format&fit=crop",
  apple_pie: "https://images.unsplash.com/photo-1519869325930-281384150729?q=80&w=1000&auto=format&fit=crop",
  fish_chips: "https://images.unsplash.com/photo-1579619172935-139a0221601a?q=80&w=1000&auto=format&fit=crop",
  sushi: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?q=80&w=1000&auto=format&fit=crop",
  falafel: "https://images.unsplash.com/photo-1547058886-af77d0185007?q=80&w=1000&auto=format&fit=crop",
  kabob: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1000&auto=format&fit=crop",
  lasagna: "https://images.unsplash.com/photo-1574894709920-11b28e7367e3?q=80&w=1000&auto=format&fit=crop",
  french_toast: "https://images.unsplash.com/photo-1484723091739-30a097e8f929?q=80&w=1000&auto=format&fit=crop",
  quesadilla: "https://images.unsplash.com/photo-1615870216519-2f9fa575fa5c?q=80&w=1000&auto=format&fit=crop",
  butter_chicken: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?q=80&w=1000&auto=format&fit=crop",
  meatballs: "https://images.unsplash.com/photo-1529042410759-befb1204b468?q=80&w=1000&auto=format&fit=crop",
  bruschetta: "https://images.unsplash.com/photo-1572656631137-7935297eff55?q=80&w=1000&auto=format&fit=crop",
  caprese_salad: "https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?q=80&w=1000&auto=format&fit=crop",
  risotto: "https://images.unsplash.com/photo-1476124369491-e7addf5db371?q=80&w=1000&auto=format&fit=crop",
  creamy_pasta: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?q=80&w=1000&auto=format&fit=crop",
  mac_and_cheese: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?q=80&w=1000&auto=format&fit=crop",
  tuna_salad: "https://images.unsplash.com/photo-1540420773420-3366772f4999?q=80&w=1000&auto=format&fit=crop",
  roasted_veggies: "https://images.unsplash.com/photo-1624462966581-bc6d768cbce5?q=80&w=1000&auto=format&fit=crop",
  jollof_rice: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?q=80&w=1000&auto=format&fit=crop",
  egusi_soup: "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1000&auto=format&fit=crop",
  meat_pie: "https://images.unsplash.com/photo-1608039755401-742074f0548d?q=80&w=1000&auto=format&fit=crop",
  pepper_soup: "https://images.unsplash.com/photo-1547592165-e1d17fed6005?q=80&w=1000&auto=format&fit=crop",
  fufu: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?q=80&w=1000&auto=format&fit=crop",
  suya: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1000&auto=format&fit=crop",
  puff_puff: "https://images.unsplash.com/photo-1551024601-bec78aea704b?q=80&w=1000&auto=format&fit=crop",
  pad_thai: "https://images.unsplash.com/photo-1559311648-d46f4d8593d6?q=80&w=1000&auto=format&fit=crop",
  biryani: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?q=80&w=1000&auto=format&fit=crop",
  empanadas: "https://images.unsplash.com/photo-1541518763669-27fef04b14ea?q=80&w=1000&auto=format&fit=crop",
  paella: "https://images.unsplash.com/photo-1534080391025-347b4c98a643?q=80&w=1000&auto=format&fit=crop",
  jerk_chicken: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?q=80&w=1000&auto=format&fit=crop",
  curry_goat: "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?q=80&w=1000&auto=format&fit=crop",
  croissant: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=1000&auto=format&fit=crop"
};

function getBestFoodImage(query: string, category?: string): string {
  if (category) {
    const normCategory = category.toLowerCase().trim().replace(/ /g, "_");
    if (foodImageMap[normCategory]) {
      return foodImageMap[normCategory];
    }
  }
  const q = query.toLowerCase();
  for (const key of Object.keys(foodImageMap)) {
    const spaceKey = key.replace(/_/g, " ");
    const undKey = key.replace(/ /g, "_");
    if (q.includes(key) || q.includes(spaceKey) || q.includes(undKey)) {
      return foodImageMap[key];
    }
  }
  // Generic beautiful food close-up
  return "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop";
}

// API endpoint to generate recipe ideas
app.post("/api/chef/generate", async (req, res) => {
  try {
    const { ingredients, settings, ratedRecipes = [] } = req.body;

    if (!ingredients || String(ingredients).trim() === "") {
      return res.status(400).json({ error: "Please list at least one ingredient." });
    }

    const { dietary = "None", maxTime = "Any", cravings = "Anything", skillLevel = "Beginner" } = settings || {};

    const systemInstruction = `You are an elite gourmet Michelin-star personal chef living in the user's pocket named P18.
Your goal is to tell the user exactly what they can cook based on the ingredients they have at home, minimizing food waste.
Generate exactly 3 distinct, delicious meal options that match the constraints.
Be creative, inclusive, and embrace global/multicultural cuisines! 

IMPORTANT: Offer traditional and authentic recipes from different countries whenever possible. This includes West African/Nigerian native staples (such as Nigerian Jollof Rice, Nigerian Fried Rice, savory Meat Pie, Egusi Soup, Pepper Soup, Fufu, Puff Puff, Suya) and other cultural masterpieces from around the world (like Spanish Paella, Indian Biryani or Butter Chicken, Thai Pad Thai, Jamaican Jerk Chicken, Mexican Tacos, Japanese Sushi, French Croissants, etc.). If the user's ingredient list or craving preference matches any country or style, lean into authentic traditional recipes of that heritage!

For each recipe, also provide an "imageCategory" representing the exact culinary archetype of the generated dish. Choose the closest matching value from this list: pasta, chicken_hash, chicken_breast, roasted_chicken, chicken_wings, beef_rice_bowl, croquettes, steak, salmon, baked_salmon, salad, soup, stew, curry, tacos, pizza, breakfast, fried_rice, veggie_stirfry, roasted_potatoes, scrambled_eggs, avocado_toast, loaded_fries, burger, pancakes, waffles, shrimp_seafood, ramen, pork_chops, lamb_chops, grilled_cheese, dessert, fruit_parfait, chocolate_cake, apple_pie, fish_chips, sushi, falafel, kabob, lasagna, french_toast, quesadilla, butter_chicken, meatballs, bruschetta, caprese_salad, risotto, creamy_pasta, mac_and_cheese, tuna_salad, roasted_veggies, jollof_rice, egusi_soup, meat_pie, pepper_soup, fufu, suya, puff_puff, pad_thai, biryani, empanadas, paella, jerk_chicken, curry_goat, croissant.`;

    let prompt = `I have these ingredients in my fridge/pantry/freezer: "${ingredients}".

My preferences:
- Dietary constraints: ${dietary}
- Time constraint: ${maxTime}
- Cooking level: ${skillLevel}
- Craving or style: ${cravings}
`;

    if (ratedRecipes && ratedRecipes.length > 0) {
      const positiveReviews = ratedRecipes.filter((r: any) => r.rating >= 4).map((r: any) => r.recipeName).join(", ");
      const negativeReviews = ratedRecipes.filter((r: any) => r.rating <= 2).map((r: any) => r.recipeName).join(", ");
      if (positiveReviews) {
        prompt += `\nI loved these dishes before, please tailor to my taste: ${positiveReviews}.`;
      }
      if (negativeReviews) {
        prompt += `\nI did not like these dishes, please avoid similar styles: ${negativeReviews}.`;
      }
    }

    prompt += `\nGenerate exactly 3 recipes. Provide a structured JSON array matching the schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of exactly 3 custom recipe suggestions",
          items: {
            type: Type.OBJECT,
            required: [
              "id",
              "name",
              "description",
              "prepTime",
              "cookTime",
              "totalTime",
              "calories",
              "imageCategory",
              "hasIngredients",
              "missingIngredients",
              "substitutionTip",
              "instructions",
              "nutrients"
            ],
            properties: {
              id: { type: Type.STRING, description: "A unique short alphanumeric string identifier" },
              name: { type: Type.STRING, description: "Gourmet, appetizing name of the dish" },
              description: { type: Type.STRING, description: "Brief, warm, inviting description of the taste and appeal" },
              prepTime: { type: Type.STRING, description: "Preparation time, e.g. '10 mins'" },
              cookTime: { type: Type.STRING, description: "Cooking time, e.g. '15 mins'" },
              totalTime: { type: Type.STRING, description: "Total time, e.g. '25 mins'" },
              calories: { type: Type.INTEGER, description: "Estimated total calories per serving" },
              imageCategory: { type: Type.STRING, description: "Closest matching food category from the instructions list" },
              hasIngredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["name", "amount"],
                  properties: {
                    name: { type: Type.STRING, description: "Ingredient name from user's list" },
                    amount: { type: Type.STRING, description: "Approximate amount needed" }
                  }
                }
              },
              missingIngredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["name", "amount", "aisle"],
                  properties: {
                    name: { type: Type.STRING, description: "Missing ingredient to complete the recipe" },
                    amount: { type: Type.STRING, description: "Amount needed to purchase" },
                    aisle: { type: Type.STRING, description: "Grocery store aisle, e.g. 'Produce', 'Pantry', 'Spices', 'Meat', 'Dairy'" }
                  }
                }
              },
              substitutionTip: { type: Type.STRING, description: "Encouraging tip for substituting any ingredient if missing (e.g. 'No garlic? Garlic powder or a pinch of onion powder works wonderfully too!')" },
              instructions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Sequential step-by-step cooking steps"
              },
              nutrients: {
                type: Type.OBJECT,
                required: ["protein", "carbs", "fat"],
                properties: {
                  protein: { type: Type.STRING, description: "Protein content, e.g. '24g'" },
                  carbs: { type: Type.STRING, description: "Carbohydrates content, e.g. '45g'" },
                  fat: { type: Type.STRING, description: "Fat content, e.g. '12g'" },
                  fiber: { type: Type.STRING, description: "Optional fiber content, e.g. '5g'" }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text || "[]";
    let recipes = JSON.parse(text);

    // Decorate each generated recipe with a beautiful high-quality Unsplash image
    recipes = recipes.map((recipe: any) => {
      let img = getBestFoodImage(recipe.name, recipe.imageCategory);
      return {
        ...recipe,
        imageUrl: img
      };
    });

    res.json({ recipes });
  } catch (error: any) {
    console.error("Gemini Recipe Generation Error:", error);
    res.status(500).json({ error: "Chef P18 is currently thinking in the kitchen. Please check back in a second or verify your ingredients!" });
  }
});

// API endpoint to fetch a dynamic image from Unsplash or Pexels
app.get("/api/chef/image", async (req, res) => {
  try {
    const query = req.query.query as string;
    if (!query) {
      return res.status(400).json({ error: "Query parameter is required." });
    }

    let imageUrl = "";

    // 1. Try with Unsplash Access Key if available in env
    if (process.env.UNSPLASH_ACCESS_KEY) {
      try {
        const unsplashRes = await fetch(
          `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&client_id=${process.env.UNSPLASH_ACCESS_KEY}`
        );
        if (unsplashRes.ok) {
          const data = await unsplashRes.json();
          if (data.results && data.results.length > 0) {
            imageUrl = data.results[0].urls.regular || data.results[0].urls.small;
          }
        }
      } catch (err) {
        console.warn("Unsplash key-based fetch failed, falling back:", err);
      }
    }

    // 2. Fallback: Try Unsplash NAPI (keyless public web-search)
    if (!imageUrl) {
      try {
        const napiRes = await fetch(
          `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}`
        );
        if (napiRes.ok) {
          const data = await napiRes.json();
          if (data.results && data.results.length > 0) {
            imageUrl = data.results[0].urls.regular || data.results[0].urls.small;
          }
        }
      } catch (err) {
        console.warn("Unsplash NAPI fetch failed, falling back to local static images:", err);
      }
    }

    // 3. Fallback: Try Pexels if API key is present
    if (!imageUrl && process.env.PEXELS_API_KEY) {
      try {
        const pexelsRes = await fetch(
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1`,
          {
            headers: {
              Authorization: process.env.PEXELS_API_KEY,
            },
          }
        );
        if (pexelsRes.ok) {
          const data = await pexelsRes.json();
          if (data.photos && data.photos.length > 0) {
            imageUrl = data.photos[0].src.medium || data.photos[0].src.large;
          }
        }
      } catch (err) {
        console.warn("Pexels fetch failed:", err);
      }
    }

    res.json({ imageUrl: imageUrl || "" });
  } catch (error) {
    console.error("Image Fetch Error:", error);
    res.status(500).json({ error: "Failed to fetch image." });
  }
});

// Vite middleware configuration for development vs production
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`P18 Server is cooking at http://localhost:${PORT}`);
  });
}

start();
