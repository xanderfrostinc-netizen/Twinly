import { geminiService } from './geminiService';

export interface UserInterests {
  tags: string[];
  behavioralData: Record<string, number>;
}

export const soulSync = {
  calculateResonance(userA: UserInterests, userB: UserInterests) {
    // 5x weight for niche behavioral data vs 1x for demographics
    // Demographics are simplified here, focusing on niche interests
    const commonTags = userA.tags.filter(tag => userB.tags.includes(tag));
    const tagScore = (commonTags.length / Math.max(userA.tags.length, userB.tags.length)) * 100;
    
    // Weighted resonance model
    // In a real app, this would be more complex, involving behavioral data
    // For now, we'll use a combination of tag overlap and a Gemini-powered analysis
    return tagScore;
  },

  async getDeepResonance(userA: any, userB: any) {
    const analysis = await geminiService.analyzeResonance(userA, userB);
    return analysis;
  }
};
