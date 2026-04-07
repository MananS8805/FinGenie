import { enableScreens } from 'react-native-screens'
enableScreens(false)
import { useState, useEffect } from 'react'
import { View, ActivityIndicator, Text } from 'react-native'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import HomeScreen from '../screens/HomeScreen'
import ExpensesScreen from '../screens/ExpensesScreen'
import InvestScreen from '../screens/InvestScreen'
import BudgetsScreen from '../screens/BudgetsScreen'
import ProfileScreen from '../screens/ProfileScreen'
import LoginScreen from '../screens/LoginScreen'
import RegisterScreen from '../screens/RegisterScreen'
import { auth } from '../services/auth'

const Tab = createBottomTabNavigator()

export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    auth.isLoggedIn().then(loggedIn => {
      setIsLoggedIn(loggedIn)
      setChecking(false)
    })
  }, [])

  if (checking) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0A0F1E', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#7C3AED" size="large" />
      </View>
    )
  }

  if (!isLoggedIn) {
    if (showRegister) {
      return <RegisterScreen onRegister={() => setIsLoggedIn(true)} onGoLogin={() => setShowRegister(false)} />
    }
    return <LoginScreen onLogin={() => setIsLoggedIn(true)} onGoRegister={() => setShowRegister(true)} />
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarIcon: () => (
            <Text style={{ fontSize: 20 }}>
              {route.name === 'Home' ? '🏠' :
               route.name === 'Expenses' ? '💳' :
               route.name === 'Invest' ? '📈' :
               route.name === 'Budgets' ? '⏱️' : '👤'}
            </Text>
          ),
          tabBarActiveTintColor: '#7C3AED',
          tabBarInactiveTintColor: '#6B7280',
          tabBarStyle: {
            backgroundColor: '#111827',
            borderTopColor: '#1F2937',
            paddingBottom: 8,
            paddingTop: 8,
            height: 65,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' }
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Expenses" component={ExpensesScreen} />
        <Tab.Screen name="Invest" component={InvestScreen} />
        <Tab.Screen name="Budgets" component={BudgetsScreen} />
        <Tab.Screen name="Profile">
          {() => <ProfileScreen onLogout={() => setIsLoggedIn(false)} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  )
}