// =============================================================================
// App.js — Punto de entrada y navegación de Carnicería San Juan
// -----------------------------------------------------------------------------
// Usa React Navigation (Native Stack). Todas las pantallas comparten el mismo
// estilo de encabezado con los colores de la marca.
// =============================================================================


import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS } from './src/theme/colors';

import LoginScreen from './src/screens/LoginScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import InicioScreen from './src/screens/InicioScreen';
import ProductosScreen from './src/screens/ProductosScreen';
import NosotrosScreen from './src/screens/NosotrosScreen';
import InfoContactoScreen from './src/screens/InfoContactoScreen';
import AdminInventarioScreen from './src/screens/AdminInventarioScreen';


const Stack = createNativeStackNavigator();

// Estilo común del header (guinda con texto blanco)
const opcionesHeader = {
  headerStyle: { backgroundColor: COLORS.primario },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '800' },
  contentStyle: { backgroundColor: COLORS.fondo },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        {/* TODO: Envolver en un AuthContext y elegir initialRouteName según exista un token guardado */}
        <Stack.Navigator initialRouteName="Login" screenOptions={opcionesHeader}>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Registro" component={RegistroScreen} options={{ title: 'Registro' }} />
          <Stack.Screen name="Inicio" component={InicioScreen} options={{ title: 'San Juan' }} />
          <Stack.Screen name="Productos" component={ProductosScreen} options={{ title: 'Productos' }} />
          <Stack.Screen name="Nosotros" component={NosotrosScreen} options={{ title: 'Nosotros' }} />
          <Stack.Screen name="InfoContacto" component={InfoContactoScreen} options={{ title: 'Contacto' }} />
          <Stack.Screen
            name="AdminInventario"
            component={AdminInventarioScreen}
            options={{ title: 'Inventario' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
