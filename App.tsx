import { useState } from 'react';
import { Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import BottomNav, { Tab } from './components/BottomNav';
import WorkoutScreen from './screens/WorkoutScreen';
import HistoryScreen from './screens/HistoryScreen';
import SettingsScreen from './screens/SettingsScreen';
import { TrainerId, TRAINERS } from './trainer';

const isWeb = Platform.OS === 'web';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('workout');
  const [selectedTrainerId, setSelectedTrainerId] = useState<TrainerId>('sarah');

  const trainer = TRAINERS[selectedTrainerId];

  // On web, center a phone-width column and letterbox the rest of the window.
  return (
    <View style={styles.page}>
      <SafeAreaView style={[styles.safe, isWeb && styles.phoneFrame]}>
        <StatusBar style="light" />
        {activeTab === 'workout' && <WorkoutScreen trainer={trainer} />}
        {activeTab === 'history' && <HistoryScreen trainer={trainer} />}
        {activeTab === 'settings' && (
          <SettingsScreen
            selectedTrainerId={selectedTrainerId}
            onSelectTrainer={setSelectedTrainerId}
          />
        )}
        <BottomNav activeTab={activeTab} onChange={setActiveTab} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: isWeb ? '#111317' : '#f5f6f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safe: { flex: 1, width: '100%', backgroundColor: '#f5f6f8' },
  phoneFrame: {
    width: 390,
    maxWidth: '100%',
    maxHeight: 844,
    borderRadius: 28,
    overflow: 'hidden',
    // Subtle phone shadow on web.
    boxShadow: '0 10px 40px rgba(0,0,0,0.45)',
  } as any,
});
