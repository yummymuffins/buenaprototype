import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { theme } from './theme';

// Inline chat video. On web the source is served from the project's public/
// folder; on native it would be a bundled/remote asset.
export default function VideoPlayer({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.muted = false;
  });

  return (
    <View style={styles.wrap}>
      <VideoView
        style={styles.video}
        player={player}
        contentFit="cover"
        nativeControls
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 240,
    aspectRatio: 9 / 16,
    borderRadius: theme.radius,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: theme.border,
  },
  video: { width: '100%', height: '100%' },
});
