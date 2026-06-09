import { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert, Image
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { API_BASE } from '../config';

export default function RecipeLibraryScreen({ navigation, route }) {
  const [urlInput, setUrlInput] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [importing, setImporting] = useState(false);
  const queryClient = useQueryClient();

  const selectMode = route.params?.selectMode;
  const listId = route.params?.listId;

  const { data: recipes, isLoading } = useQuery({
    queryKey: ['recipes', tagFilter],
    queryFn: () => axios.get(`${API_BASE}/recipes`, {
      params: tagFilter ? { tag: tagFilter } : {}
    }).then(r => r.data),
  });

  const { data: tagSuggestions } = useQuery({
    queryKey: ['tags', tagFilter],
    queryFn: () => axios.get(`${API_BASE}/tags/suggestions`, {
      params: { q: tagFilter }
    }).then(r => r.data),
    enabled: tagFilter.length > 0,
  });

  const importRecipe = async () => {
    if (!urlInput.trim()) return;
    setImporting(true);
    try {
      await axios.post(`${API_BASE}/recipes/import`, { url: urlInput.trim() });
      queryClient.invalidateQueries(['recipes']);
      setUrlInput('');
      Alert.alert('Success', 'Recipe imported!');
    } catch (e) {
      Alert.alert('Error', 'Could not import recipe. Check the URL and try again.');
    } finally {
      setImporting(false);
    }
  };

  const deleteRecipe = useMutation({
    mutationFn: (id) => axios.delete(`${API_BASE}/recipes/${id}`),
    onSuccess: () => queryClient.invalidateQueries(['recipes']),
  });

  const addToList = useMutation({
    mutationFn: (recipeId) =>
      axios.post(`${API_BASE}/lists/${listId}/recipes`, { recipe_id: recipeId }),
    onSuccess: () => {
      queryClient.invalidateQueries(['list', listId]);
      navigation.navigate('ListsTab', {
        screen: 'ShoppingList',
        params: { listId }
      });
    },
    onError: (e) => {
      Alert.alert('Error', e.response?.data?.detail || 'Could not add recipe to list.');
    }
  });

  const handleRecipePress = (recipe) => {
    if (selectMode) {
      Alert.alert('Add to List', `Add "${recipe.title}" to your list?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add', onPress: () => addToList.mutate(recipe.id) },
      ]);
    } else {
      navigation.navigate('RecipeDetail', { recipeId: recipe.id });
    }
  };

  const handleRecipeLongPress = (recipe) => {
    Alert.alert(recipe.title, 'What would you like to do?', [
      {
        text: 'Delete Recipe',
        style: 'destructive',
        onPress: () => deleteRecipe.mutate(recipe.id),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (isLoading) return <ActivityIndicator style={{ flex: 1 }} />;

  return (
    <View style={styles.container}>
      {/* Import URL input */}
      <View style={styles.importRow}>
        <TextInput
          style={styles.input}
          placeholder="Paste recipe URL to import..."
          value={urlInput}
          onChangeText={setUrlInput}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={[styles.importButton, importing && styles.importButtonDisabled]}
          onPress={importRecipe}
          disabled={importing}
        >
          <Text style={styles.importButtonText}>{importing ? '...' : 'Import'}</Text>
        </TouchableOpacity>
      </View>

      {/* Tag filter */}
      <View style={styles.filterRow}>
        <TextInput
          style={styles.filterInput}
          placeholder="Filter by tag..."
          value={tagFilter}
          onChangeText={setTagFilter}
        />
        {tagFilter.length > 0 && (
          <TouchableOpacity onPress={() => setTagFilter('')}>
            <Text style={styles.clearFilter}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tag suggestions */}
      {tagSuggestions?.length > 0 && tagFilter.length > 0 && (
        <View style={styles.suggestions}>
          {tagSuggestions.map(tag => (
            <TouchableOpacity
              key={tag.id}
              style={styles.suggestion}
              onPress={() => setTagFilter(tag.name)}
            >
              <Text style={styles.suggestionText}>{tag.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {selectMode && (
        <Text style={styles.selectBanner}>Tap a recipe to add it to your list</Text>
      )}

      <FlatList
        data={recipes}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.recipeCard}
            onPress={() => handleRecipePress(item)}
            onLongPress={() => handleRecipeLongPress(item)}
          >
            {item.image_url && (
              <Image source={{ uri: item.image_url }} style={styles.recipeImage} />
            )}
            <View style={styles.recipeInfo}>
              <Text style={styles.recipeTitle}>{item.title}</Text>
              <Text style={styles.recipeMeta}>
                {item.servings} servings
                {item.ready_in_minutes ? `  ·  ${item.ready_in_minutes} min` : ''}
                {item.rating ? `  ·  ${'★'.repeat(item.rating)}` : ''}
              </Text>
              {item.tags?.length > 0 && (
                <View style={styles.tagRow}>
                  {item.tags.map(tag => (
                    <View key={tag} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No recipes yet. Paste a URL above to import one!</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  importRow: { flexDirection: 'row', padding: 16, gap: 8, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee' },
  input: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 15 },
  importButton: { backgroundColor: '#2d6a4f', borderRadius: 8, paddingHorizontal: 16,
    justifyContent: 'center' },
  importButtonDisabled: { backgroundColor: '#aaa' },
  importButtonText: { color: '#fff', fontWeight: '600' },
  filterRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1,
    borderBottomColor: '#eee', gap: 8 },
  filterInput: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6, fontSize: 15 },
  clearFilter: { fontSize: 18, color: '#999', paddingHorizontal: 4 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16,
    paddingVertical: 8, backgroundColor: '#fff', gap: 8 },
  suggestion: { backgroundColor: '#e8f5e9', borderRadius: 16, paddingHorizontal: 12,
    paddingVertical: 4 },
  suggestionText: { color: '#2d6a4f', fontSize: 14 },
  selectBanner: { backgroundColor: '#e8f5e9', textAlign: 'center', padding: 10,
    color: '#2d6a4f', fontWeight: '600' },
  recipeCard: { flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 16,
    marginTop: 12, borderRadius: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  recipeImage: { width: 90, height: 90 },
  recipeInfo: { flex: 1, padding: 12 },
  recipeTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  recipeMeta: { fontSize: 13, color: '#888', marginBottom: 6 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: { backgroundColor: '#e8f5e9', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontSize: 12, color: '#2d6a4f' },
  empty: { textAlign: 'center', marginTop: 60, color: '#999', fontSize: 16 },
});