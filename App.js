import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Text } from 'react-native';

import ListsScreen from './screens/ListsScreen';
import ShoppingListScreen from './screens/ShoppingListScreen';
import RecipeLibraryScreen from './screens/RecipeLibraryScreen';
import RecipeDetailScreen from './screens/RecipeDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const queryClient = new QueryClient();

function ListsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Lists" component={ListsScreen} options={{ title: 'Shopping Lists' }} />
      <Stack.Screen name="ShoppingList" component={ShoppingListScreen} options={{ title: 'Shopping List' }} />
    </Stack.Navigator>
  );
}

function RecipesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="RecipeLibrary" component={RecipeLibraryScreen} options={{ title: 'Recipe Library' }} />
      <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} options={{ title: 'Recipe' }} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <Tab.Navigator screenOptions={{ headerShown: false }}>
          <Tab.Screen
            name="ListsTab"
            component={ListsStack}
            options={{ title: 'Lists', tabBarIcon: () => <Text>🛒</Text> }}
          />
          <Tab.Screen
            name="RecipesTab"
            component={RecipesStack}
            options={{ title: 'Recipes', tabBarIcon: () => <Text>📖</Text> }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );
}