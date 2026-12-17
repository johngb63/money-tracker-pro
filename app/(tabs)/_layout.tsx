import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';

export default function TabLayout() {
  const { theme, openQuickAdd } = useApp();

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.primary,
          tabBarInactiveTintColor: theme.textSubtle,
          tabBarStyle: {
            backgroundColor: theme.tabBarBg,
            borderTopColor: theme.cardBorder,
            borderTopWidth: 1,
            height: 76,
            paddingTop: 8,
            paddingBottom: 14,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: '總覽',
            tabBarIcon: ({ color, size }) => <Ionicons name="sparkles" size={size - 1} color={color} />,
          }}
        />
        <Tabs.Screen
          name="transactions"
          options={{
            title: '明細',
            tabBarIcon: ({ color, size }) => <Ionicons name="receipt" size={size - 1} color={color} />,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            title: '報表',
            tabBarIcon: ({ color, size }) => <Ionicons name="pie-chart" size={size - 1} color={color} />,
          }}
        />
        <Tabs.Screen
          name="accounts"
          options={{
            title: '帳戶預算',
            tabBarIcon: ({ color, size }) => <Ionicons name="wallet" size={size - 1} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: '設定',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings" size={size - 1} color={color} />,
          }}
        />
      </Tabs>

      {/* Floating Quick-Add Button */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          openQuickAdd();
        }}
        style={({ pressed }) => [
          styles.fabWrap,
          { transform: [{ scale: pressed ? 0.92 : 1 }] },
        ]}
      >
        <LinearGradient
          colors={theme.fabGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fab}
        >
          <Ionicons name="add" size={30} color="#FFF" />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fabWrap: {
    position: 'absolute',
    right: 20,
    bottom: 92,
    shadowColor: '#6366F1',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
