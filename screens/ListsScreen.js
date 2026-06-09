import { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, Alert, StyleSheet, ActivityIndicator
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { API_BASE } from '../config';

export default function ListsScreen({ navigation }) {
  const [newListName, setNewListName] = useState('');
  const queryClient = useQueryClient();

  const { data: lists, isLoading } = useQuery({
    queryKey: ['lists'],
    queryFn: () => axios.get(`${API_BASE}/lists`).then(r => r.data),
  });

  const createList = useMutation({
    mutationFn: (name) => axios.post(`${API_BASE}/lists`, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries(['lists']);
      setNewListName('');
    },
  });

  const deleteList = useMutation({
    mutationFn: (id) => axios.delete(`${API_BASE}/lists/${id}`),
    onSuccess: () => queryClient.invalidateQueries(['lists']),
  });

  const handleDelete = (list) => {
    Alert.alert('Delete List', `Delete "${list.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteList.mutate(list.id) },
    ]);
  };

  const handleCreate = () => {
    if (!newListName.trim()) return;
    createList.mutate(newListName.trim());
  };

  if (isLoading) return <ActivityIndicator style={{ flex: 1 }} />;

  return (
    <View style={styles.container}>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="New list name..."
          value={newListName}
          onChangeText={setNewListName}
          onSubmitEditing={handleCreate}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={lists}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigation.navigate('ShoppingList', { listId: item.id, listName: item.name })}
            onLongPress={() => handleDelete(item)}
          >
            <View>
              <Text style={styles.listName}>{item.name}</Text>
              <Text style={styles.listDate}>
                {new Date(item.updated_at).toLocaleDateString()}
              </Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No lists yet. Create one above!</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  inputRow: { flexDirection: 'row', padding: 16, gap: 8, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee' },
  input: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 },
  addButton: { backgroundColor: '#2d6a4f', borderRadius: 8, paddingHorizontal: 16,
    justifyContent: 'center' },
  addButtonText: { color: '#fff', fontWeight: '600' },
  listItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', padding: 16, marginHorizontal: 16, marginTop: 12,
    borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4,
    elevation: 2 },
  listName: { fontSize: 17, fontWeight: '600' },
  listDate: { fontSize: 13, color: '#999', marginTop: 2 },
  arrow: { fontSize: 24, color: '#ccc' },
  empty: { textAlign: 'center', marginTop: 60, color: '#999', fontSize: 16 },
});