import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Avatar from '../components/Avatar';
import {
  CHEST_DAY,
  endedEarlyLine,
  exerciseIntro,
  makeMessage,
  Message,
  Phase,
  pickAnalysis,
  sessionIntro,
  setCue,
  Trainer,
  WORKOUT_DONE_LINE,
} from '../trainer';

export default function WorkoutScreen({ trainer }: { trainer: Trainer }) {
  const [messages, setMessages] = useState<Message[]>(() => [
    makeMessage('trainer', sessionIntro(trainer.name)),
    makeMessage('trainer', exerciseIntro(CHEST_DAY[0], 0, trainer.name)),
  ]);
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [setNumber, setSetNumber] = useState(1);
  const [phase, setPhase] = useState<Phase>('awaitVideo');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  const exercise = CHEST_DAY[exerciseIndex];

  useEffect(() => {
    const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages, typing]);

  function post(text: string) {
    setMessages((prev) => [...prev, makeMessage('trainer', text)]);
  }

  function uploadVideo() {
    if (phase !== 'awaitVideo') return;
    // Fake the upload with a video-card bubble, then fake a dynamic analysis.
    setMessages((prev) => [
      ...prev,
      makeMessage('user', `${exercise.id}-set1.mp4`, 'video'),
    ]);
    setPhase('analyzing');
    setTyping(true);

    setTimeout(() => {
      setTyping(false);
      post(pickAnalysis(exercise.id));
      // The uploaded video counts as completing set 1 — no separate check needed.
      advanceAfterSet();
    }, 1800);
  }

  function markSetDone() {
    if (phase !== 'awaitCheck') return;
    advanceAfterSet();
  }

  // Move on after the current set is complete (via video on set 1, or a check on sets 2+).
  function advanceAfterSet() {
    if (setNumber < exercise.sets) {
      // More sets in this exercise — no video, just a cue then the next check.
      const next = setNumber + 1;
      setSetNumber(next);
      post(setCue(next));
      setPhase('awaitCheck');
      return;
    }

    // Last set done — advance to the next exercise (or finish).
    const nextIndex = exerciseIndex + 1;
    if (nextIndex < CHEST_DAY.length) {
      setExerciseIndex(nextIndex);
      setSetNumber(1);
      post(exerciseIntro(CHEST_DAY[nextIndex], nextIndex, trainer.name));
      setPhase('awaitVideo');
    } else {
      post(WORKOUT_DONE_LINE);
      setPhase('done');
    }
  }

  function endEarly() {
    if (phase === 'done') return;
    setTyping(false);
    post(endedEarlyLine(trainer.name));
    setPhase('done');
  }

  const subtitle =
    phase === 'done'
      ? 'session ended'
      : typing
      ? `${trainer.name} is analyzing your form…`
      : `${exercise.name} · Set ${setNumber}/${exercise.sets} · Exercise ${
          exerciseIndex + 1
        }/${CHEST_DAY.length}`;

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Avatar trainer={trainer} size={40} />
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{trainer.name}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {phase !== 'done' && (
          <Pressable style={styles.endBtn} onPress={endEarly} hitSlop={8}>
            <Text style={styles.endBtnText}>✕ End</Text>
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <Bubble message={item} trainer={trainer} />}
          ListFooterComponent={typing ? <TypingBubble /> : null}
        />

        <View style={styles.actionRow}>
          {phase === 'awaitVideo' && (
            <ActionButton label="📹 Upload set 1 video" onPress={uploadVideo} />
          )}
          {phase === 'analyzing' && <Text style={styles.hint}>Uploading & analyzing…</Text>}
          {phase === 'awaitCheck' && (
            <ActionButton label={`✓ Mark set ${setNumber} done`} onPress={markSetDone} />
          )}
          {phase === 'done' && <Text style={styles.hint}>Workout complete 🎉</Text>}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.actionBtn} onPress={onPress}>
      <Text style={styles.actionBtnText}>{label}</Text>
    </Pressable>
  );
}

function Bubble({ message, trainer }: { message: Message; trainer: Trainer }) {
  const isTrainer = message.role === 'trainer';

  if (message.kind === 'video') {
    return (
      <View style={[styles.bubbleRow, styles.rowRight]}>
        <View style={styles.videoCard}>
          <Text style={styles.videoThumb}>🎬</Text>
          <View>
            <Text style={styles.videoName}>{message.text}</Text>
            <Text style={styles.videoMeta}>0:08 · uploaded</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.bubbleRow, isTrainer ? styles.rowLeft : styles.rowRight]}>
      {isTrainer && (
        <View style={styles.bubbleAvatar}>
          <Avatar trainer={trainer} size={28} />
        </View>
      )}
      <View style={[styles.bubble, isTrainer ? styles.bubbleTrainer : styles.bubbleUser]}>
        <Text style={isTrainer ? styles.bubbleTextTrainer : styles.bubbleTextUser}>
          {message.text}
        </Text>
      </View>
    </View>
  );
}

function TypingBubble() {
  return (
    <View style={[styles.bubbleRow, styles.rowLeft]}>
      <View style={[styles.bubble, styles.bubbleTrainer]}>
        <Text style={styles.bubbleTextTrainer}>Analyzing your form…</Text>
      </View>
    </View>
  );
}

const PRIMARY = '#3a86ff';

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1f2937',
  },
  headerText: { flex: 1 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  headerSubtitle: { color: '#9ca3af', fontSize: 12 },
  endBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#374151',
  },
  endBtnText: { color: '#f87171', fontSize: 13, fontWeight: '700' },
  listContent: { padding: 16, gap: 10 },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  bubbleAvatar: { marginBottom: 2 },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleTrainer: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  bubbleUser: { backgroundColor: PRIMARY, borderBottomRightRadius: 4 },
  bubbleTextTrainer: { color: '#111827', fontSize: 15, lineHeight: 21 },
  bubbleTextUser: { color: '#fff', fontSize: 15, lineHeight: 21 },
  videoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#111827',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    maxWidth: '78%',
  },
  videoThumb: { fontSize: 28 },
  videoName: { color: '#fff', fontSize: 15, fontWeight: '600' },
  videoMeta: { color: '#9ca3af', fontSize: 12 },
  actionRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  actionBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 13,
    width: '100%',
    alignItems: 'center',
  },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  hint: { color: '#6b7280', fontSize: 14, paddingVertical: 13 },
});
