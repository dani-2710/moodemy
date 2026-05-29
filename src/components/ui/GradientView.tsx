import React from 'react';
import { StyleSheet, View, ViewStyle, SafeAreaView, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface GradientViewProps {
  children: React.ReactNode;
  style?: ViewStyle;
  useSafeArea?: boolean;
}

export const GradientView: React.FC<GradientViewProps> = ({
  children,
  style,
  useSafeArea = true,
}) => {
  const content = <View style={[styles.content, style]}>{children}</View>;

  return (
    <LinearGradient
      colors={['#090514', '#120925', '#190E35']}
      locations={[0, 0.6, 1]}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      {useSafeArea ? (
        <SafeAreaView style={styles.safeArea}>
          {content}
        </SafeAreaView>
      ) : (
        content
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  content: {
    flex: 1,
  },
});
export default GradientView;
