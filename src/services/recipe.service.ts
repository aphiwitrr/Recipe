import type { Recipe } from 'src/types/recipe';

type RecipeMutationPayload = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>;
type RecipeUpdatePayload = Partial<RecipeMutationPayload>;

const runtimeGoogleScriptUrl =
  'AKfycbzKrtkAz7Pw_O1k2qwWlF9Va1jpcl7FhUmH8PNWdpVsbbtquVmIA9TEefxFf2Cn8U4P';
const assertApiUrl = () => {
  if (!runtimeGoogleScriptUrl) {
    throw new Error('Missing GOOGLE_SCRIPT_URL in env.');
  }
  if (
    runtimeGoogleScriptUrl.startsWith('http://') ||
    runtimeGoogleScriptUrl.startsWith('https://')
  ) {
    return runtimeGoogleScriptUrl;
  }
  return `https://script.google.com/macros/s/${runtimeGoogleScriptUrl}/exec`;
};

const parseJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Google Sheets API request failed');
  }
  return (await response.json()) as T;
};

export const recipeService = {
  async getAllRecipes(): Promise<Recipe[]> {
    const apiUrl = assertApiUrl();
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const rows = await parseJson<Recipe[]>(response);
    return [...rows].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  async addRecipe(recipe: RecipeMutationPayload) {
    const apiUrl = assertApiUrl();
    const requestBody = {
      action: 'create',
      payload: recipe,
      ...recipe,
    };
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(requestBody),
    });
    await parseJson<{ success: boolean }>(response);
  },

  async updateRecipe(id: string, updates: RecipeUpdatePayload) {
    const apiUrl = assertApiUrl();
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'update', id, payload: updates }),
    });
    await parseJson<{ success: boolean }>(response);
  },

  async deleteRecipe(id: string) {
    const apiUrl = assertApiUrl();
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete', id }),
    });
    await parseJson<{ success: boolean }>(response);
  },
};
