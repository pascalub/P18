/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Recipe {
  id: string;
  name: string;
  description: string;
  prepTime: string; // e.g. "10 mins"
  cookTime: string; // e.g. "20 mins"
  totalTime: string; // e.g. "30 mins"
  calories: number;
  imageQuery?: string; // Unsplash query search keyword
  imageCategory?: string; // Selected category for high-quality photography
  imageUrl?: string;  // Pre-calculated or fetched URL
  isCustom?: boolean; // Flag to denote custom user-created recipe
  hasIngredients: { name: string; amount: string }[];
  missingIngredients: { name: string; amount: string; aisle: string }[];
  substitutionTip?: string;
  instructions: string[];
  nutrients: {
    protein: string;
    carbs: string;
    fat: string;
    fiber?: string;
  };
}

export interface UserPreferences {
  dietary: string; // Vegetarian, Vegan, Gluten-Free, Keto, None, etc.
  maxTime: string; // 15 mins, 30 mins, 45 mins, Any
  cravings: string; // Italian, Mexican, Comfort, Healthy, etc.
  skillLevel: string; // Beginner, Intermediate, Advanced
}

export interface CookbookItem {
  id: string;
  recipe: Recipe;
  rating?: number; // 1 to 5 stars
  cookedAt: string; // ISO date
  userNotes?: string;
}

export interface TasteProfile {
  dislikedIngredients: string[];
  preferredCuisines: string[];
  favoriteRecipesCount: number;
}
