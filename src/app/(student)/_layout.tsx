import React from 'react';
import { Tabs } from 'expo-router';
import { Home, History, User } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { Platform, View, StyleSheet } from 'react-native';

export default function StudentLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#8B5CF6',
        tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.4)',
        tabBarStyle: {
          position: 'absolute',
          bottom: 24,
          left: 20,
          right: 20,
          elevation: 0,
          backgroundColor: 'rgba(15, 8, 30, 0.85)',
          borderRadius: 24,
          height: 64,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.08)',
          paddingBottom: Platform.OS === 'ios' ? 4 : 8,
          paddingTop: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.3,
          shadowRadius: 20,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Join Class',
          tabBarIcon: ({ color, size }: { color: any; size: number }) => <Home size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }: { color: any; size: number }) => <History size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }: { color: any; size: number }) => <User size={size - 2} color={color} />,
        }}
      />
      {/* Hide the dynamic session screen from tabs */}
      <Tabs.Screen
        name="session/[code]"
        options={{
          href: null,
          tabBarButton: () => null,
        }}
      />
    </Tabs>
  );
}
