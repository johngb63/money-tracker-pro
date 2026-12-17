import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';
import { Category, CategoryType } from '@/types';
import { COLOR_PALETTE, EMOJI_PRESETS } from '@/theme';
import {
  createCategory,
  deleteCategory,
  exportBackupJson,
  generateCsv,
  restoreBackupJson,
  seedDemoData,
  updateCategory,
} from '@/db/database';

export default function SettingsScreen() {
  const { theme, toggleTheme, biometricEnabled, setBiometricEnabled, month, categories, refreshAll } = useApp();

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (nextValue) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        Alert.alert('尚未啟用生物辨識', '請先在手機系統「設定」中開啟 Face ID、Touch ID 或指紋辨識。');
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: '驗證身分以啟用隱私鎖',
        cancelLabel: '取消',
        fallbackLabel: '使用裝置密碼',
      });
      if (!res.success) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    await setBiometricEnabled(nextValue);
  };

  // Category modal state
  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<CategoryType>('expense');
  const [catIcon, setCatIcon] = useState('🍜');
  const [catColor, setCatColor] = useState(COLOR_PALETTE[0]);

  const openCatModal = (cat?: Category) => {
    if (cat) {
      setEditingCat(cat);
      setCatName(cat.name);
      setCatType(cat.type);
      setCatIcon(cat.icon);
      setCatColor(cat.color);
    } else {
      setEditingCat(null);
      setCatName('');
      setCatType('expense');
      setCatIcon('✨');
      setCatColor(COLOR_PALETTE[4]);
    }
    setCatModal(true);
  };

  const handleSaveCategory = async () => {
    try {
      const payload = { name: catName, type: catType, icon: catIcon, color: catColor };
      if (editingCat) {
        await updateCategory(editingCat.id, payload);
      } else {
        await createCategory(payload);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setCatModal(false);
      await refreshAll();
    } catch (e: any) {
      Alert.alert('儲存失敗', e?.message || '無法儲存分類');
    }
  };

  const handleDeleteCategory = (cat: Category) => {
    Alert.alert('刪除分類', `確定要刪除「${cat.name}」嗎？既有交易會保留並標示為未分類。`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await deleteCategory(cat.id);
          setCatModal(false);
          await refreshAll();
        },
      },
    ]);
  };

  const handleExportCsv = async (onlyCurrentMonth: boolean) => {
    try {
      const csv = await generateCsv(onlyCurrentMonth ? month : undefined);
      const filename = `money-tracker-${onlyCurrentMonth ? month : 'all'}.csv`;
      const path = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: '匯出 CSV 報表' });
      } else {
        Alert.alert('匯出完成', `檔案已儲存至：${path}`);
      }
    } catch (e: any) {
      Alert.alert('匯出失敗', e?.message || '無法匯出 CSV');
    }
  };

  const handleBackupJson = async () => {
    try {
      const data = await exportBackupJson();
      const stamp = new Date().toISOString().slice(0, 10);
      const path = `${FileSystem.cacheDirectory}money-tracker-backup-${stamp}.json`;
      await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2), {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: '匯出 JSON 備份' });
      } else {
        Alert.alert('備份完成', `檔案已儲存至：${path}`);
      }
    } catch (e: any) {
      Alert.alert('備份失敗', e?.message || '無法建立備份');
    }
  };

  const handleRestoreJson = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const content = await FileSystem.readAsStringAsync(res.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const parsed = JSON.parse(content);
      Alert.alert('確認還原備份', '還原將會覆蓋目前所有帳戶、分類、交易與預算資料，確定要繼續嗎？', [
        { text: '取消', style: 'cancel' },
        {
          text: '確定還原',
          style: 'destructive',
          onPress: async () => {
            try {
              await restoreBackupJson(parsed);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              await refreshAll();
              Alert.alert('還原成功', '已完整還原備份資料！');
            } catch (err: any) {
              Alert.alert('還原失敗', err?.message || '備份檔格式不正確');
            }
          },
        },
      ]);
    } catch (e: any) {
      Alert.alert('讀取失敗', e?.message || '無法讀取備份檔');
    }
  };

  const handleSeedDemo = async () => {
    const count = await seedDemoData(month);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await refreshAll();
    Alert.alert('範例資料已載入', `已新增 ${count} 筆示範交易與本月預算。`);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>設定與資料</Text>

        {/* Appearance & Security */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.rowBetween}>
            <View style={styles.rowLeft}>
              <Ionicons name={theme.mode === 'dark' ? 'moon' : 'sunny'} size={20} color={theme.primary} />
              <View>
                <Text style={[styles.rowTitle, { color: theme.text }]}>深色霓虹模式</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>切換深邃曜黑 / 純淨亮白外觀</Text>
              </View>
            </View>
            <Switch
              value={theme.mode === 'dark'}
              onValueChange={toggleTheme}
              trackColor={{ false: '#CBD5E1', true: theme.primary }}
            />
          </View>

          <View style={[styles.rowBetween, { borderTopWidth: 1, borderTopColor: theme.divider, paddingTop: 12 }]}>
            <View style={styles.rowLeft}>
              <Ionicons name="finger-print" size={20} color={theme.accent} />
              <View>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Face ID / Touch ID 隱私鎖</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>開啟 App 或從背景切回時自動鎖定</Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleToggleBiometric}
              trackColor={{ false: '#CBD5E1', true: theme.accent }}
            />
          </View>
        </View>

        {/* Categories Management */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>自訂分類管理</Text>
            <Pressable onPress={() => openCatModal()} style={[styles.smallBtn, { backgroundColor: theme.primarySoft }]}>
              <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '800' }}>＋ 新增分類</Text>
            </Pressable>
          </View>
          <View style={styles.catWrap}>
            {categories.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => openCatModal(c)}
                style={[styles.catBadge, { backgroundColor: c.color + '24', borderColor: c.color + '66' }]}
              >
                <Text>{c.icon}</Text>
                <Text style={[styles.catBadgeText, { color: theme.text }]}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Export & Backup */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>匯出與備份還原</Text>
          <Pressable onPress={() => handleExportCsv(true)} style={[styles.actionRow, { borderBottomColor: theme.divider }]}>
            <Ionicons name="document-text-outline" size={20} color={theme.income} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>匯出本月 CSV（Excel 相容）</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>含 UTF-8 BOM，Excel 開啟中文不亂碼</Text>
            </View>
            <Ionicons name="share-outline" size={18} color={theme.textSubtle} />
          </Pressable>

          <Pressable onPress={() => handleExportCsv(false)} style={[styles.actionRow, { borderBottomColor: theme.divider }]}>
            <Ionicons name="albums-outline" size={20} color={theme.transfer} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>匯出全部紀錄 CSV</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>匯出歷史所有收支與轉帳紀錄</Text>
            </View>
            <Ionicons name="share-outline" size={18} color={theme.textSubtle} />
          </Pressable>

          <Pressable onPress={handleBackupJson} style={[styles.actionRow, { borderBottomColor: theme.divider }]}>
            <Ionicons name="cloud-download-outline" size={20} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>匯出完整 JSON 備份</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>包含所有帳戶、分類、交易與預算，換機無痛轉移</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSubtle} />
          </Pressable>

          <Pressable onPress={handleRestoreJson} style={[styles.actionRow, { borderBottomColor: theme.divider }]}>
            <Ionicons name="cloud-upload-outline" size={20} color={theme.warning} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>從 JSON 備份還原</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>選取先前的備份檔並完整還原</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSubtle} />
          </Pressable>

          <Pressable onPress={handleSeedDemo} style={[styles.actionRow, { borderBottomWidth: 0 }]}>
            <Ionicons name="sparkles-outline" size={20} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>載入範例資料</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>快速生成近 3 個月收支與預算以檢視圖表</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSubtle} />
          </Pressable>
        </View>

        {/* Privacy & Paid App Info */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>關於光語記帳 Pro</Text>
          <Text style={[styles.aboutText, { color: theme.textMuted }]}>
            版本 1.0.0（一次買斷版 · 無廣告 · 無訂閱）{'\n'}
            所有帳務資料 100% 儲存於您的裝置本機 SQLite 資料庫，不需註冊帳號、不上傳任何個人財務資料至外部伺服器。
          </Text>
        </View>
      </ScrollView>

      {/* Category Modal */}
      <Modal visible={catModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCatModal(false)}>
        <View style={[styles.modalWrap, { backgroundColor: theme.bg }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setCatModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {editingCat ? '編輯分類' : '新增分類'}
            </Text>
            {editingCat ? (
              <Pressable onPress={() => handleDeleteCategory(editingCat)}>
                <Ionicons name="trash-outline" size={22} color={theme.danger} />
              </Pressable>
            ) : (
              <View style={{ width: 24 }} />
            )}
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={[styles.label, { color: theme.textMuted }]}>類型</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['expense', 'income'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setCatType(t)}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor: catType === t ? theme.primarySoft : theme.card,
                      borderColor: catType === t ? theme.primary : theme.cardBorder,
                    },
                  ]}
                >
                  <Text style={{ color: theme.text, fontWeight: '700' }}>
                    {t === 'expense' ? '支出分類' : '收入分類'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>分類名稱</Text>
            <TextInput
              value={catName}
              onChangeText={setCatName}
              placeholder="例如：寵物支出、健身房"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />

            <Text style={[styles.label, { color: theme.textMuted }]}>選擇圖示</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_PRESETS.map((em) => (
                <Pressable
                  key={em}
                  onPress={() => setCatIcon(em)}
                  style={[
                    styles.emojiBtn,
                    {
                      backgroundColor: catIcon === em ? theme.primarySoft : theme.card,
                      borderColor: catIcon === em ? theme.primary : theme.cardBorder,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>{em}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>代表色</Text>
            <View style={styles.colorGrid}>
              {COLOR_PALETTE.map((col) => (
                <Pressable
                  key={col}
                  onPress={() => setCatColor(col)}
                  style={[
                    styles.colorDot,
                    { backgroundColor: col, borderWidth: catColor === col ? 3 : 0, borderColor: '#FFF' },
                  ]}
                />
              ))}
            </View>

            <Pressable onPress={handleSaveCategory} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.primaryBtnText}>儲存分類</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 110, gap: 16 },
  title: { fontSize: 24, fontWeight: '900' },
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 12, marginTop: 2 },
  smallBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  catBadgeText: { fontSize: 12, fontWeight: '700' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  aboutText: { fontSize: 13, lineHeight: 20 },
  modalWrap: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalBody: { paddingHorizontal: 18, paddingBottom: 40, gap: 12 },
  label: { fontSize: 13, fontWeight: '700', marginTop: 4 },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15 },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  primaryBtn: {
    marginTop: 14,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
