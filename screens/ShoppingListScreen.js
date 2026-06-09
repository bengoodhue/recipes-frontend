import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, Alert, StyleSheet, ActivityIndicator, SectionList, Image
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { API_BASE } from '../config';

export default function ShoppingListScreen({ route, navigation }) {
  const { listId, listName } = route.params;
  const [manualItem, setManualItem] = useState('');
  const [expandedItems, setExpandedItems] = useState(new Set());
  const queryClient = useQueryClient();

  useEffect(() => {
    navigation.setOptions({ title: listName });
  }, [listName]);

  const { data: list, isLoading } = useQuery({
    queryKey: ['list', listId],
    queryFn: () => axios.get(`${API_BASE}/lists/${listId}`).then(r => r.data),
  });

  const checkItem = useMutation({
    mutationFn: ({ id, is_checked }) =>
      axios.patch(`${API_BASE}/lists/${listId}/items/${id}`, { is_checked }),
    onSuccess: () => queryClient.invalidateQueries(['list', listId]),
  });

  const markPantry = useMutation({
    mutationFn: ({ id, is_pantry_staple }) =>
      axios.patch(`${API_BASE}/lists/${listId}/items/${id}`, { is_pantry_staple }),
    onSuccess: () => queryClient.invalidateQueries(['list', listId]),
  });

  const deleteItem = useMutation({
    mutationFn: (id) => axios.delete(`${API_BASE}/lists/${listId}/items/${id}`),
    onSuccess: () => queryClient.invalidateQueries(['list', listId]),
  });

  const addManualItem = useMutation({
    mutationFn: (name) => axios.post(`${API_BASE}/lists/${listId}/items`, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries(['list', listId]);
      setManualItem('');
    },
  });

  const removeRecipe = useMutation({
    mutationFn: (recipeId) => axios.delete(`${API_BASE}/lists/${listId}/recipes/${recipeId}`),
    onSuccess: () => queryClient.invalidateQueries(['list', listId]),
  });

  const handleItemPress = (item) => {
    checkItem.mutate({ id: item.id, is_checked: !item.is_checked });
  };

  const handleItemLongPress = (item) => {
    Alert.alert(item.name, 'What would you like to do?', [
      {
        text: item.is_pantry_staple ? 'Remove Pantry Staple' : 'Mark Pantry Staple',
        onPress: () => markPantry.mutate({ id: item.id, is_pantry_staple: !item.is_pantry_staple }),
      },
      {
        text: 'Delete Item',
        style: 'destructive',
        onPress: () => deleteItem.mutate(item.id),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const toggleExpand = (itemId) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  if (isLoading) return <ActivityIndicator style={{ flex: 1 }} />;

  const recipes = list?.recipes || [];
  const items = list?.items || [];

  const active = items.filter(i => !i.is_checked && !i.is_pantry_staple);
  const pantry = items.filter(i => i.is_pantry_staple && !i.is_checked);
  const checked = items.filter(i => i.is_checked);

  const aisleMap = {};
  active.forEach(item => {
    const aisle = item.aisle || 'Other';
    if (!aisleMap[aisle]) aisleMap[aisle] = [];
    aisleMap[aisle].push(item);
  });

  const aisleOrder = [
    'Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Pantry', 'Spices & Herbs',
    'Oils & Vinegars', 'Condiments & Sauces', 'Canned Goods', 'Baking', 'Alcohol', 'Other'
  ];

  const sortedAisles = Object.keys(aisleMap).sort((a, b) => {
    const ai = aisleOrder.findIndex(o => a.toLowerCase().includes(o.toLowerCase()));
    const bi = aisleOrder.findIndex(o => b.toLowerCase().includes(o.toLowerCase()));
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const sections = [
    ...sortedAisles.map(aisle => ({ title: aisle, data: aisleMap[aisle] })),
    ...(pantry.length ? [{ title: '🧂 Pantry Staples', data: pantry }] : []),
    ...(checked.length ? [{ title: '✓ Already Got It', data: checked }] : []),
  ];

  const renderItem = ({ item }) => {
    const isExpanded = expandedItems.has(item.id);
    const breakdown = item.recipe_breakdown || [];
    const hasBreakdown = breakdown.length > 0 && !item.is_manual;

    return (
      <TouchableOpacity
        style={[
          styles.item,
          item.is_checked && styles.itemChecked,
          item.is_pantry_staple && styles.itemPantry,
          item.has_unit_conflict && styles.itemConflict,
        ]}
        onPress={() => handleItemPress(item)}
        onLongPress={() => handleItemLongPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.itemMain}>
          <View style={styles.itemLeft}>
            <View style={[styles.checkbox, item.is_checked && styles.checkboxChecked]}>
              {item.is_checked && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemName, item.is_checked && styles.itemNameChecked]}>
                {item.name}
              </Text>
              {item.has_unit_conflict && (
                <Text style={styles.conflictLabel}>⚠️ Check quantities</Text>
              )}
            </View>
          </View>
          <View style={styles.itemRight}>
            <Text style={[styles.quantity, item.is_checked && styles.itemNameChecked]}>
              {item.display_quantity || ''}
            </Text>
            {hasBreakdown && (
              <TouchableOpacity
                onPress={() => toggleExpand(item.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.expandButton}
              >
                <Text style={styles.expandChevron}>{isExpanded ? '▲' : '▼'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {isExpanded && (
          <View style={styles.breakdown}>
            {breakdown.map(b => {
              const recipe = recipes.find(r => r.id === b.recipe_id);
              return (
                <Text key={b.recipe_id} style={styles.breakdownLine}>
                  <Text style={styles.breakdownRecipe}>
                    {recipe?.title || `Recipe #${b.recipe_id}`}
                  </Text>
                  {': '}{b.display}
                </Text>
              );
            })}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderRecipeCard = ({ item: recipe }) => (
    <View style={styles.recipeCard}>
      {recipe.image_url ? (
        <Image source={{ uri: recipe.image_url }} style={styles.recipeCardImage} />
      ) : (
        <View style={[styles.recipeCardImage, styles.recipeCardImagePlaceholder]}>
          <Text style={styles.recipeCardImagePlaceholderText}>🍽</Text>
        </View>
      )}
      <Text style={styles.recipeCardTitle} numberOfLines={2}>{recipe.title}</Text>
      <TouchableOpacity
        style={styles.recipeCardRemove}
        onPress={() =>
          Alert.alert('Remove Recipe', `Remove "${recipe.title}" from this list?`, [
            { text: 'Remove', style: 'destructive', onPress: () => removeRecipe.mutate(recipe.id) },
            { text: 'Cancel', style: 'cancel' },
          ])
        }
      >
        <Text style={styles.recipeCardRemoveText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  const ListHeader = () => (
    <>
      {/* Recipe cards */}
      {recipes.length > 0 && (
        <View style={styles.recipeStrip}>
          <FlatList
            horizontal
            data={recipes}
            keyExtractor={r => r.id.toString()}
            renderItem={renderRecipeCard}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recipeStripContent}
          />
        </View>
      )}

      {/* Add recipe button */}
      <TouchableOpacity
        style={styles.addRecipeButton}
        onPress={() => navigation.navigate('RecipesTab', {
          screen: 'RecipeLibrary',
          params: { selectMode: true, listId }
        })}
      >
        <Text style={styles.addRecipeText}>+ Add Recipe</Text>
      </TouchableOpacity>

      {/* Manual item input */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Add single item..."
          value={manualItem}
          onChangeText={setManualItem}
          onSubmitEditing={() => manualItem.trim() && addManualItem.mutate(manualItem.trim())}
          returnKeyType="done"
        />
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => manualItem.trim() && addManualItem.mutate(manualItem.trim())}
        >
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        ListHeaderComponent={<ListHeader />}
        ListEmptyComponent={
          <Text style={styles.empty}>No items yet. Add a recipe or item above!</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },

  // Recipe strip
  recipeStrip: { paddingVertical: 12 },
  recipeStripContent: { paddingHorizontal: 16, gap: 10 },
  recipeCard: {
    width: 130, backgroundColor: '#fff', borderRadius: 10, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  recipeCardImage: { width: '100%', height: 70 },
  recipeCardImagePlaceholder: { backgroundColor: '#e8f4f0', alignItems: 'center', justifyContent: 'center' },
  recipeCardImagePlaceholderText: { fontSize: 24 },
  recipeCardTitle: { fontSize: 12, fontWeight: '600', color: '#333', padding: 8, paddingBottom: 4 },
  recipeCardRemove: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 10,
    width: 20, height: 20, alignItems: 'center', justifyContent: 'center',
  },
  recipeCardRemoveText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  // Add recipe + input
  addRecipeButton: {
    backgroundColor: '#2d6a4f', marginHorizontal: 16, marginBottom: 10,
    borderRadius: 10, padding: 14, alignItems: 'center',
  },
  addRecipeText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  inputRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 8, fontSize: 16,
  },
  addButton: { backgroundColor: '#2d6a4f', borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center' },
  addButtonText: { color: '#fff', fontWeight: '600' },

  // Section header
  sectionHeader: {
    fontSize: 13, fontWeight: '700', color: '#888', paddingHorizontal: 16,
    paddingVertical: 6, backgroundColor: '#f5f5f5', textTransform: 'uppercase', letterSpacing: 0.5,
  },

  // Item
  item: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12,
    marginHorizontal: 16, marginBottom: 6, borderRadius: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  itemChecked: { opacity: 0.45 },
  itemPantry: { borderLeftWidth: 3, borderLeftColor: '#95d5b2' },
  itemConflict: { borderLeftWidth: 3, borderLeftColor: '#e9c46a' },
  itemMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  itemRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkbox: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2,
    borderColor: '#ccc', alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#2d6a4f', borderColor: '#2d6a4f' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '700' },
  itemName: { fontSize: 16, fontWeight: '500' },
  itemNameChecked: { textDecorationLine: 'line-through', color: '#aaa' },
  conflictLabel: { fontSize: 12, color: '#e9c46a', marginTop: 2 },
  quantity: { fontSize: 15, color: '#666' },
  expandButton: { paddingLeft: 4 },
  expandChevron: { fontSize: 10, color: '#aaa' },

  // Breakdown
  breakdown: {
    marginTop: 8, paddingTop: 8,
    borderTopWidth: 1, borderTopColor: '#f0f0f0',
    gap: 3,
  },
  breakdownLine: { fontSize: 13, color: '#666', paddingLeft: 34 },
  breakdownRecipe: { fontWeight: '600', color: '#444' },

  empty: { textAlign: 'center', marginTop: 60, color: '#999', fontSize: 16 },
});
