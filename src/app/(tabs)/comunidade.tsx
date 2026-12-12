import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, Screen, Tag } from '@/components/ui';
import { communityRoutes } from '@/data/mock/community';
import { countryFlags } from '@/data/mock/countries';
import { colors, spacing } from '@/theme';
import { formatKm } from '@/utils/format';

const surfaceColor = { excelente: colors.success, bom: colors.route, irregular: colors.warning, mau: colors.danger };

export default function ComunidadeScreen() {
  return (
    <Screen brand={{ subtitle: 'Comunidade' }} title="Comunidade" subtitle="Rotas gravadas e partilhadas por outros motards">
      {communityRoutes.map((c) => (
        <Card key={c.id}>
          <View style={styles.head}>
            <AppText variant="bodyStrong" style={{ flex: 1 }}>
              {countryFlags[c.country]} {c.title}
            </AppText>
            <Ionicons name="heart" size={18} color={colors.primary} />
            <AppText variant="label">{c.likes}</AppText>
          </View>
          <View style={styles.tags}>
            <Tag label={`@${c.author}`} />
            <Tag label={formatKm(c.distanceKm)} color={colors.text} />
            <Tag label={`asfalto ${c.surface}`} color={surfaceColor[c.surface]} />
            <Tag label={`📷 ${c.photos}`} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
