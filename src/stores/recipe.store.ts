import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Recipe } from 'src/types/recipe';
import { recipeService } from 'src/services/recipe.service';

type RecipeMutationPayload = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>;
type RecipeUpdatePayload = Partial<RecipeMutationPayload>;

export const useRecipeStore = defineStore('recipe', () => {
  const recipes = ref<Recipe[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchRecipes = async () => {
    loading.value = true;
    error.value = null;
    try {
      recipes.value = await recipeService.getAllRecipes();
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch recipes';
    } finally {
      loading.value = false;
    }
  };

  const addRecipe = async (recipe: RecipeMutationPayload) => {
    loading.value = true;
    error.value = null;
    try {
      await recipeService.addRecipe(recipe);
      await fetchRecipes(); // refresh list
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Failed to add recipe';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const updateRecipe = async (id: string, updates: RecipeUpdatePayload) => {
    loading.value = true;
    error.value = null;
    try {
      await recipeService.updateRecipe(id, updates);
      await fetchRecipes(); // refresh list
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Failed to update recipe';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const deleteRecipe = async (id: string) => {
    loading.value = true;
    error.value = null;
    try {
      await recipeService.deleteRecipe(id);
      await fetchRecipes(); // refresh list
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Failed to delete recipe';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return {
    recipes,
    loading,
    error,
    fetchRecipes,
    addRecipe,
    updateRecipe,
    deleteRecipe
  };
});
