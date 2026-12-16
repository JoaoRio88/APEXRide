import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSession } from '@/api/auth';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { useInbox, useMessageRealtime } from '@/api/messages';
import { useMyProfile } from '@/api/profile';
import { Image } from 'expo-image';
import { AppText } from '@/components/ui';
import { colors, touch } from '@/theme';
import { badgeText } from '@/utils/messages';

/** Sino (mensagens por ler e perguntas por moderar) e avatar, como no cabeçalho das maquetes. */
export function HeaderActions() {
  const { session } = useSession();
  const { routes } = useCommunityRoutes();
  const pending = routes.filter((r) => r.mine).reduce((a, r) => a + (r.pendingQuestions ?? 0), 0);
  useMessageRealtime();
  const { unread } = useInbox();
  const total = pending + unread;
  const badge = badgeText(total);
  const label = [unread ? `${unread} mensagens por ler` : null, pending ? `${pending} perguntas por responder` : null].filter(Boolean).join(', ');
  const profile = useMyProfile(session?.user.id);
  const initial = (profile.displayName || session?.user.email || 'M').slice(0, 1).toUpperCase();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ? `Avisos: ${label}` : 'Avisos'}
        onPress={() => router.push('/avisos')}
        style={styles.btn}
      >
        <Ionicons name="notifications-outline" size={28} color={colors.text} />
        {badge ? (
          <View style={styles.count}>
            <AppText style={styles.countText}>{badge}</AppText>
          </View>
        ) : null}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Perfil" onPress={() => router.navigate('/perfil')} style={styles.btn}>
        <View style={styles.avatar}>
          {profile.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={{ width: 36, height: 36, borderRadius: 18 }} contentFit="cover" />
          ) : (
            <AppText style={styles.avatarText}>{initial}</AppText>
          )}
        </View>
        <View style={[styles.online, { backgroundColor: session ? colors.success : colors.textMuted }]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { width: touch.glove, height: touch.glove, alignItems: 'center', justifyContent: 'center' },
  count: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countText: { color: '#fff', fontSize: 11, lineHeight: 14, fontWeight: '800' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.text, fontSize: 18, fontWeight: '800' },
  online: { position: 'absolute', right: 8, bottom: 8, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.background },
});
