import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTripWishes } from '@/api/tripWishes';
import { AppText, Card } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import { bikeChecklist } from '@/services/trip/longTrip';
import { colors, spacing, touch } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

/** Lista das viagens desejadas no Perfil; cada uma abre a preparação (check da mota, equipamento e regras). */
export function TripWishesCard() {
  const wishes = useTripWishes();
  if (!wishes.length) {
    return (
      <Card>
        <AppText color="textSecondary">
          Ainda não guardaste nenhuma. No Planeador ou numa rota mítica, toca em "Guardar nos desejos" para preparar a viagem com tempo.
        </AppText>
      </Card>
    );
  }
  return (
    <Card>
      {wishes.map((w, i) => {
        const total = bikeChecklist(w).length;
        const done = w.checked.length;
        return (
          <Pressable
            key={w.id}
            accessibilityRole="button"
            accessibilityLabel={`${w.title}, ${done} de ${total} verificações feitas`}
            onPress={() => router.push(`/desejo/${w.id}`)}
            style={({ pressed }) => [styles.row, i > 0 && styles.divider, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Ionicons name="heart" size={24} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {w.title}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {[formatKm(w.distanceKm), formatDuration(w.durationMin), w.countries.map((c) => countryFlags[c]).join(' ')].join(' · ')}
              </AppText>
              <AppText variant="caption" color={done >= total ? 'success' : 'warning'}>
                {done >= total ? 'Mota verificada' : `Verificação da mota: ${done} de ${total}`}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.glove + 8, paddingVertical: spacing.sm },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
});
