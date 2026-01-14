import { useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useAppStore } from '@/lib/store';
import { Redirect, useRouter } from 'expo-router';

type Slide = {
  title: string;
  body: string;
};

const SLIDES: Slide[] = [
  {
    title: 'Welcome to Family Hub',
    body: 'A single place to keep your household organized—tasks, spending, and members in sync.',
  },
  {
    title: 'Why it matters',
    body: 'Stay aligned on chores and money without endless chats. See what is due and what was spent at a glance.',
  },
  {
    title: 'Built for offline life',
    body: 'Create tasks and expenses even without internet. Everything syncs when you are back online.',
  },
  {
    title: 'Made by Danyil Kurka',
    body: 'I created this to manage my family and personal life better—and now you can use it too.',
  },
];

export default function IntroScreen() {
  const router = useRouter();
  const introCompleted = useAppStore((state) => state.introCompleted);
  const setIntroCompleted = useAppStore((state) => state.setIntroCompleted);
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  if (introCompleted) {
    return <Redirect href="/" />;
  }

  const handleNext = () => {
    if (index === SLIDES.length - 1) {
      setIntroCompleted(true);
      router.replace('/(auth)/sign-in');
      return;
    }
    const next = Math.min(index + 1, SLIDES.length - 1);
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  const handleSkip = () => {
    setIntroCompleted(true);
    router.replace('/(auth)/sign-in');
  };

  return (
    <Screen className="bg-slate-900" contentClassName="flex-1 bg-slate-900">
      <View className="flex-1 bg-slate-900">
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
            setIndex(nextIndex);
          }}>
          {SLIDES.map((slide, i) => (
            <View key={slide.title} style={{ width }} className="gap-8 px-6 py-12">
              <View className="rounded-3xl border border-white/10 bg-white/10 p-6 shadow-lg shadow-black/40">
                <Text className="text-xs font-semibold uppercase tracking-[3px] text-emerald-200">
                  Family App
                </Text>
                <Text className="mt-3 text-3xl font-bold text-white">{slide.title}</Text>
                <Text className="mt-4 text-lg leading-7 text-slate-100">{slide.body}</Text>
              </View>
              <View className="flex-row items-center justify-center gap-2">
                {SLIDES.map((_, dotIndex) => (
                  <View
                    key={dotIndex}
                    className={`h-2 rounded-full ${
                      dotIndex === index ? 'w-8 bg-white' : 'w-2 bg-white/40'
                    }`}
                  />
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      <View className="flex-row items-center justify-between px-4 pb-6">
        <Button variant="ghost" onPress={handleSkip} className="active:bg-white/10">
          <Text className="text-white">Skip</Text>
        </Button>
        <Button onPress={handleNext} className="bg-white">
          <Text className="font-semibold text-slate-900">
            {index === SLIDES.length - 1 ? 'Get started' : 'Next'}
          </Text>
        </Button>
      </View>
    </Screen>
  );
}
