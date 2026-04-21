export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface Recipe {
  id?: string;
  recipeName: string;
  category: string;
  ingredients: Ingredient[];
  steps?: string;
  note?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}
