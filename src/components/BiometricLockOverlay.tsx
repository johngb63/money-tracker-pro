import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';

export function BiometricLockOverlay() {
  const { theme, isLocked, unlockApp } = useApp();
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [authBusy, setAuthBusy] = useState<boolean>(false);

  const runAuth = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setErrorMsg('');
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: '驗證身分以開啟光語記帳 Pro',
        cancelLabel: '取消',
        fallbackLabel: '使用裝置密碼',
        disableDeviceFallback: false,
      });
      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        unlockApp();
      } else if (result.error !== 'user_cancel' && result.error !== 'system_cancel') {
        setErrorMsg('驗證未通過，請再試一次');
      }
    } catch {
      setErrorMsg('無法啟動生物辨識，請重試');
    } finally {
      setAuthBusy(false);
    }
  };

  useEffect(() => {
    if (isLocked) {
      runAuth();
    }
  }, [isLocked]);

  if (!isLocked) return null;

  return (
    <View style={[styles.overlay, { backgroundColor: theme.bg }]}>
      <LinearGradient
        colors={theme.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconRing}
      >
        <Ionicons name="lock-closed" size={42} color="#FFF" />
      </LinearGradient>

      <Text style={[styles.title, { color: theme.text }]}>光語記帳 Pro 已上鎖</Text>
      <Text style={[styles.sub, { color: theme.textMuted }]}>
        您的財務紀錄受到 Face ID / Touch ID 隱私保護
      </Text>

      {errorMsg ? <Text style={[styles.error, { color: theme.danger }]}>{errorMsg}</Text> : null}

      <Pressable onPress={runAuth} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1, marginTop: 24 }]}>
        <LinearGradient
          colors={theme.fabGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.unlockBtn}
        >
          <Ionicons name="finger-print" size={22} color="#FFF" />
          <Text style={styles.unlockText}>{authBusy ? '驗證中...' : '立即解鎖'}</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconRing: {
    width: 96,
    height: 96,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366F1',
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  sub: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  error: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    height: 52,
    borderRadius: 16,
  },
  unlockText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
