import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert, Image
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { API_BASE } from '../config';

export default function RecipeDetailScreen({ route, navigation }) {
  const { recipeId } = route.params;
  const queryClient = useQueryClient();

  const [editingTags, setEditingTags] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [localTags, setLocalTags] = useState([]);
  const [localRating, setLocalRating] = useState(0);
  const [suggestions, setSuggestions] = useState([]);

  const { data: recipe, isLoading } = useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: () => axios.get(`${API_BASE}/recipes/${recipeId}`).then(r => r.data),
  });

  useEffect(() => {
    if (recipe) {
      setLocalTags(recipe.tags || []);
      setLocalRating(recipe.rating || 0);
      navigation.setOptions({ title: recipe.title });
    }
  }, [recipe]);

  useEffect(() => {
    if (tagInput.length > 0) {
      axios.get(`${API_BASE}/tags/suggestions`, { params: { q: tagInput } })
        .then(r => setSuggestions(r.data.map(t => t.name)))
        .catch(() => setSuggestions([]));
    } else {
      setSuggestions([]);
    }
  }, [tagInput]);

  const updateRecipe = useMutation({
    mutationFn: (data) => axios.patch(`${API_BASE}/recipes/${recipeId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['recipe', recipeId]);
      queryClient.invalidateQueries(['recipes']);
      setEditingTags(false);
      setTagInput('');
    },
  });

  const deleteRecipe = useMutation({
    mutationFn: () => axios.delete(`${API_BASE}/recipes/${recipeId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['recipes']);
      navigation.goBack();
    },
  });

  const handleSaveTags = () => {
    updateRecipe.mutate({ tags: localTags, rating: localRating });
  };

  const handleAddTag = (name) => {
    const trimmed = name.trim();
    if (!trimmed || localTags.includes(trimmed)) return;
    setLocalTags([...localTags, trimmed]);
    setTagInput('');
    setSuggestions([]);
  };

  const handleRemoveTag = (tag) => {
    setLocalTags(localTags.filter(t => t !== tag));
  };

  const handleRating = (rating) => {
    setLocalRating(rating);
    updateRecipe.mutate({ rating, tags: localTags });
  };

  const handleDelete = () => {
    Alert.alert('Delete Recipe', `Delete "${recipe.title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteRecipe.mutate() },
    ]);
  };

  if (isLoading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!recipe) return <Text style={styles.empty}>Recipe not found.</Text>;

  return (
    <ScrollView style={styles.container}>
      {/* Hero image */}
      {recipe.image_url && (
        <Image source={{ uri: recipe.image_url }} style={styles.heroImage} />
      )}

      <View style={styles.body}>
        {/* Title + meta */}
        <Text style={styles.title}>{recipe.title}</Text>
        <View style={styles.metaRow}>
          {recipe.servings && (
            <View style={styles.metaBadge}>
              <Text style={styles.metaText}>🍽 {recipe.servings} servings</Text>
            </View>
          )}
          {recipe.ready_in_minutes && (
            <View style={styles.metaBadge}>
              <Text style={styles.metaText}>⏱ {recipe.ready_in_minutes} min</Text>
            </View>
          )}
        </View>

        {/* Dietary flags */}
        <View style={styles.flagRow}>
          {recipe.is_vegetarian && <View style={styles.flag}><Text style={styles.flagText}>🌱 Vegetarian</Text></View>}
          {recipe.is_vegan && <View style={styles.flag}><Text style={styles.flagText}>🌿 Vegan</Text></View>}
          {recipe.is_gluten_free && <View style={styles.flag}><Text style={styles.flagText}>🌾 Gluten-Free</Text></View>}
          {recipe.is_dairy_free && <View style={styles.flag}><Text style={styles.flagText}>🥛 Dairy-Free</Text></View>}
        </View>

        {/* Rating */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rating</Text>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity key={star} onPress={() => handleRating(star)}>
                <Text style={[styles.star, star <= localRating && styles.starFilled]}>★</Text>
              </TouchableOpacity>
            ))}
            {localRating > 0 && (
              <TouchableOpacity onPress={() => handleRating(0)} style={styles.clearRating}>
                <Text style={styles.clearRatingText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Tags */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Tags</Text>
            <TouchableOpacity onPress={() => setEditingTags(!editingTags)}>
              <Text style={styles.editLink}>{editingTags ? 'Done' : 'Edit'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tagRow}>
            {localTags.map(tag => (
              <TouchableOpacity
                key={tag}
                style={styles.tag}
                onPress={() => editingTags && handleRemoveTag(tag)}
              >
                <Text style={styles.tagText}>{tag}{editingTags ? ' ✕' : ''}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {editingTags && (
            <View style={styles.tagInputArea}>
              <View style={styles.tagInputRow}>
                <TextInput
                  style={styles.tagInput}
                  placeholder="Add a tag..."
                  value={tagInput}
                  onChangeText={setTagInput}
                  onSubmitEditing={() => handleAddTag(tagInput)}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  style={styles.addTagButton}
                  onPress={() => handleAddTag(tagInput)}
                >
                  <Text style={styles.addTagButtonText}>Add</Text>
                </TouchableOpacity>
              </View>
              {suggestions.length > 0 && (
                <View style={styles.suggestions}>
                  {suggestions.map(s => (
                    <TouchableOpacity
                      key={s}
                      style={styles.suggestion}
                      onPress={() => handleAddTag(s)}
                    >
                      <Text style={styles.suggestionText}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              <TouchableOpacity style={styles.saveTagsButton} onPress={handleSaveTags}>
                <Text style={styles.saveTagsText}>Save Tags</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Ingredients */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          {recipe.ingredients?.map((ing, i) => (
            <View key={i} style={styles.ingredientRow}>
              <Text style={styles.ingredientAmount}>
                {ing.amount > 0 ? `${ing.amount} ${ing.unit}`.trim() : ''}
              </Text>
              <Text style={styles.ingredientName}>{ing.name}</Text>
            </View>
          ))}
        </View>

        {/* Source link */}
        <View style={styles.section}>
          <Text style={styles.sourceLabel}>Source</Text>
          <Text style={styles.sourceUrl} numberOfLines={1}>{recipe.url}</Text>
        </View>

        {/* Delete button */}
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>Delete Recipe</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  heroImage: { width: '100%', height: 220 },
  body: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  metaRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  metaBadge: { backgroundColor: '#e8f5e9', borderRadius: 20, paddingHorizontal: 12,
    paddingVertical: 4 },
  metaText: { fontSize: 14, color: '#2d6a4f' },
  flagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  flag: { backgroundColor: '#f0fdf4', borderRadius: 20, paddingHorizontal: 10,
    paddingVertical: 3, borderWidth: 1, borderColor: '#86efac' },
  flagText: { fontSize: 13, color: '#166534' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10, color: '#333' },
  sectionTitleRow: { flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10 },
  editLink: { color: '#2d6a4f', fontWeight: '600' },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  star: { fontSize: 32, color: '#ddd' },
  starFilled: { color: '#f4a261' },
  clearRating: { marginLeft: 8 },
  clearRatingText: { color: '#999', fontSize: 13 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#e8f5e9', borderRadius: 16, paddingHorizontal: 12,
    paddingVertical: 5 },
  tagText: { color: '#2d6a4f', fontSize: 14 },
  tagInputArea: { marginTop: 12 },
  tagInputRow: { flexDirection: 'row', gap: 8 },
  tagInput: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, backgroundColor: '#fff' },
  addTagButton: { backgroundColor: '#2d6a4f', borderRadius: 8, paddingHorizontal: 16,
    justifyContent: 'center' },
  addTagButtonText: { color: '#fff', fontWeight: '600' },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  suggestion: { backgroundColor: '#e8f5e9', borderRadius: 16, paddingHorizontal: 12,
    paddingVertical: 4 },
  suggestionText: { color: '#2d6a4f', fontSize: 14 },
  saveTagsButton: { backgroundColor: '#2d6a4f', borderRadius: 8, padding: 12,
    alignItems: 'center', marginTop: 12 },
  saveTagsText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  ingredientRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1,
    borderBottomColor: '#eee' },
  ingredientAmount: { width: 100, fontSize: 14, color: '#666' },
  ingredientName: { flex: 1, fontSize: 15 },
  sourceLabel: { fontSize: 13, color: '#999', marginBottom: 4 },
  sourceUrl: { fontSize: 13, color: '#2d6a4f' },
  deleteButton: { marginTop: 8, marginBottom: 40, borderWidth: 1, borderColor: '#e63946',
    borderRadius: 10, padding: 14, alignItems: 'center' },
  deleteButtonText: { color: '#e63946', fontWeight: '600', fontSize: 15 },
  empty: { textAlign: 'center', marginTop: 60, color: '#999' },
});