<template>
  <q-page class="q-pa-md">
    <div class="row q-col-gutter-md q-mb-md">
      <div class="col-12 col-md-4">
        <q-input
          v-model="searchKeyword"
          outlined
          dense
          clearable
          label="Search recipe name"
          placeholder="เช่น ชาไทยเย็น"
          debounce="250"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>
      </div>
      <div class="col-12 col-md-3">
        <q-select
          v-model="selectedCategory"
          outlined
          dense
          emit-value
          map-options
          clearable
          :options="categoryOptions"
          label="Filter category"
        />
      </div>
      <div class="col-12 col-md-3">
        <q-select
          v-model="sortMode"
          outlined
          dense
          emit-value
          map-options
          :options="sortOptions"
          label="Sort"
        />
      </div>
      <div class="col-12 col-md-2">
        <q-btn
          class="full-width"
          color="primary"
          icon="add"
          label="Add Recipe"
          @click="openCreateDialog"
        />
      </div>
    </div>

    <q-banner v-if="recipeStore.error" dense rounded class="bg-red-1 text-red-10 q-mb-md">
      {{ recipeStore.error }}
    </q-banner>

    <q-card>
      <q-card-section>
        <div class="text-h6">Recipes ({{ filteredRecipes.length }})</div>
      </q-card-section>
      <q-separator />
      <q-list separator>
        <q-item v-if="recipeStore.loading">
          <q-item-section>Loading recipes...</q-item-section>
        </q-item>
        <q-item v-else-if="filteredRecipes.length === 0">
          <q-item-section>ไม่พบข้อมูลสูตร</q-item-section>
        </q-item>
        <q-item v-for="(recipe, index) in filteredRecipes" :key="recipe.id ?? `${recipe.recipeName}-${index}`">
          <q-item-section>
            <q-item-label class="text-weight-medium">{{ recipe.recipeName }}</q-item-label>
            <q-item-label caption>
              {{ recipe.category }} • {{ recipe.ingredients.length }} ingredients
            </q-item-label>
            <q-item-label caption v-if="recipe.note">{{ recipe.note }}</q-item-label>
          </q-item-section>
          <q-item-section side class="row no-wrap q-gutter-sm">
            <q-btn dense flat icon="edit" color="primary" @click="openEditDialog(recipe)" />
            <q-btn dense flat icon="delete" color="negative" @click="confirmDelete(recipe)" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-card>

    <q-dialog v-model="formDialogOpen" persistent>
      <q-card style="width: 680px; max-width: 95vw">
        <q-card-section>
          <div class="text-h6">{{ isEditMode ? 'Edit Recipe' : 'Create Recipe' }}</div>
        </q-card-section>
        <q-separator />
        <q-card-section class="q-gutter-md">
          <q-input
            v-model="form.recipeName"
            outlined
            dense
            label="Recipe name"
            :rules="[(val) => !!val || 'Recipe name is required']"
          />
          <q-input
            v-model="form.category"
            outlined
            dense
            label="Category"
            :rules="[(val) => !!val || 'Category is required']"
          />
          <q-input v-model="form.steps" type="textarea" outlined dense label="Steps (optional)" />
          <q-input v-model="form.note" type="textarea" outlined dense label="Note (optional)" />

          <div class="text-subtitle2">Ingredients</div>
          <div
            v-for="(ingredient, index) in form.ingredients"
            :key="index"
            class="row q-col-gutter-sm items-center"
          >
            <div class="col-12 col-md-5">
              <q-input v-model="ingredient.name" outlined dense label="Ingredient name" />
            </div>
            <div class="col-4 col-md-3">
              <q-input v-model.number="ingredient.quantity" outlined dense type="number" label="Qty" min="0">
                <template #prepend>
                  <q-btn
                    dense
                    flat
                    round
                    size="sm"
                    icon="remove"
                    @click="decreaseQuantity(index)"
                  />
                </template>
                <template #append>
                  <q-btn
                    dense
                    flat
                    round
                    size="sm"
                    icon="add"
                    @click="increaseQuantity(index)"
                  />
                </template>
              </q-input>
            </div>
            <div class="col-6 col-md-3">
              <q-input v-model="ingredient.unit" outlined dense label="Unit" />
            </div>
            <div class="col-2 col-md-1">
              <q-btn
                dense
                flat
                round
                color="negative"
                icon="remove_circle"
                :disable="form.ingredients.length <= 1"
                @click="removeIngredient(index)"
              />
            </div>
          </div>
          <q-btn flat dense color="primary" icon="add" label="Add ingredient" @click="addIngredient" />
        </q-card-section>
        <q-separator />
        <q-card-actions align="right">
          <q-btn flat label="Cancel" @click="formDialogOpen = false" />
          <q-btn color="primary" :label="isEditMode ? 'Update' : 'Create'" @click="submitForm" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useRecipeStore } from 'src/stores/recipe.store';
import type { Ingredient, Recipe } from 'src/types/recipe';

const $q = useQuasar();
const recipeStore = useRecipeStore();

const formDialogOpen = ref(false);
const isEditMode = ref(false);
const editingRecipeId = ref<string | null>(null);
const searchKeyword = ref('');
const selectedCategory = ref<string | null>(null);
const sortMode = ref<'createdAtDesc' | 'updatedAtDesc'>('createdAtDesc');
type RecipeMutationPayload = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>;

const createDefaultIngredient = (): Ingredient => ({
  name: '',
  quantity: 0,
  unit: '',
});

const form = ref({
  recipeName: '',
  category: '',
  ingredients: [createDefaultIngredient()],
  steps: '',
  note: '',
});

const resetForm = () => {
  form.value = {
    recipeName: '',
    category: '',
    ingredients: [createDefaultIngredient()],
    steps: '',
    note: '',
  };
  editingRecipeId.value = null;
  isEditMode.value = false;
};

const categoryOptions = computed(() => {
  const categories = new Set(recipeStore.recipes.map((recipe) => recipe.category).filter(Boolean));
  return [...categories].sort().map((value) => ({ label: value, value }));
});

const sortOptions = [
  { label: 'Created ล่าสุด', value: 'createdAtDesc' },
  { label: 'Updated ล่าสุด', value: 'updatedAtDesc' },
];

const filteredRecipes = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase();
  const list = recipeStore.recipes.filter((recipe) => {
    const keywordMatch = keyword ? recipe.recipeName.toLowerCase().includes(keyword) : true;
    const categoryMatch = selectedCategory.value ? recipe.category === selectedCategory.value : true;
    return keywordMatch && categoryMatch;
  });
  return list.sort((a, b) => {
    const sortField = sortMode.value === 'updatedAtDesc' ? 'updatedAt' : 'createdAt';
    const left = new Date(a[sortField]).getTime();
    const right = new Date(b[sortField]).getTime();
    return right - left;
  });
});

const addIngredient = () => {
  form.value.ingredients.push(createDefaultIngredient());
};

const removeIngredient = (index: number) => {
  form.value.ingredients.splice(index, 1);
};

const increaseQuantity = (index: number) => {
  const ingredient = form.value.ingredients[index];
  if (!ingredient) return;
  const current = Number(ingredient.quantity ?? 0);
  ingredient.quantity = current + 1;
};

const decreaseQuantity = (index: number) => {
  const ingredient = form.value.ingredients[index];
  if (!ingredient) return;
  const current = Number(ingredient.quantity ?? 0);
  ingredient.quantity = Math.max(0, current - 1);
};

const validateForm = () => {
  if (!form.value.recipeName.trim() || !form.value.category.trim()) {
    $q.notify({ type: 'negative', message: 'Recipe name และ category จำเป็นต้องกรอก' });
    return false;
  }
  const hasInvalidIngredient = form.value.ingredients.some(
    (item) => !item.name.trim() || item.quantity <= 0 || !item.unit.trim(),
  );
  if (hasInvalidIngredient) {
    $q.notify({ type: 'negative', message: 'กรอกข้อมูล ingredient ให้ครบและ quantity ต้องมากกว่า 0' });
    return false;
  }
  return true;
};

const openCreateDialog = () => {
  resetForm();
  formDialogOpen.value = true;
};

const openEditDialog = (recipe: Recipe) => {
  isEditMode.value = true;
  editingRecipeId.value = recipe.id ?? null;
  form.value = {
    recipeName: recipe.recipeName,
    category: recipe.category,
    ingredients: recipe.ingredients.map((item) => ({ ...item })),
    steps: recipe.steps ?? '',
    note: recipe.note ?? '',
  };
  formDialogOpen.value = true;
};

const submitForm = async () => {
  if (!validateForm()) return;
  const payload: RecipeMutationPayload = {
    recipeName: form.value.recipeName.trim(),
    category: form.value.category.trim(),
    ingredients: form.value.ingredients.map((item) => ({
      name: item.name.trim(),
      quantity: Number(item.quantity),
      unit: item.unit.trim(),
    })),
  };
  const steps = form.value.steps.trim();
  const note = form.value.note.trim();
  if (steps) payload.steps = steps;
  if (note) payload.note = note;

  try {
    if (isEditMode.value && editingRecipeId.value) {
      await recipeStore.updateRecipe(editingRecipeId.value, payload);
      $q.notify({ type: 'positive', message: 'อัปเดตสูตรเรียบร้อย' });
    } else {
      await recipeStore.addRecipe(payload);
      $q.notify({ type: 'positive', message: 'เพิ่มสูตรเรียบร้อย' });
    }
    formDialogOpen.value = false;
    resetForm();
  } catch {
    $q.notify({ type: 'negative', message: recipeStore.error ?? 'บันทึกสูตรไม่สำเร็จ' });
  }
};

const confirmDelete = (recipe: Recipe) => {
  $q.dialog({
    title: 'Confirm Delete',
    message: `ต้องการลบสูตร "${recipe.recipeName}" ใช่หรือไม่?`,
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void (async () => {
      if (!recipe.id) return;
      try {
        await recipeStore.deleteRecipe(recipe.id);
        $q.notify({ type: 'positive', message: 'ลบสูตรเรียบร้อย' });
      } catch {
        $q.notify({ type: 'negative', message: recipeStore.error ?? 'ลบสูตรไม่สำเร็จ' });
      }
    })();
  });
};

onMounted(async () => {
  await recipeStore.fetchRecipes();
});
</script>
