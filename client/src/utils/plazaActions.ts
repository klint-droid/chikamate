import { PlazaSpotDefinition } from '../types';
import {
  sendChat,
  sendDrawTopic,
  sendEmote,
  sendProfileUpdate,
} from '../network/colyseusClient';
import { useGameStore } from '../store/useGameStore';

/**
 * Executes the interactive action when a player clicks or presses [E]
 * at a Plaza side store, café, photobooth, study nook, snack cart, or stage.
 */
export function triggerPlazaSpot(spot: PlazaSpotDefinition): void {
  const store = useGameStore.getState();

  switch (spot.kind) {
    case 'boutique':
      store.setProfileModalOpen(true);
      break;
    case 'photobooth':
      store.setPhotoboothOpen(true);
      break;
    case 'cafe': {
      const nextProp = store.heldProp === 'milktea' ? 'coffee' : 'milktea';
      sendProfileUpdate({ heldProp: nextProp });
      sendEmote('tea');
      sendChat(
        nextProp === 'milktea'
          ? '🧋 Picked up a fresh Boba Milk Tea from Boba & Brew!'
          : '☕ Grabbed an Iced Barako from Boba & Brew!'
      );
      break;
    }
    case 'snacks':
      sendProfileUpdate({ heldProp: 'isaw' });
      sendEmote('heart');
      sendChat('🍢 Fresh sizzling Isaw from the street cart!');
      break;
    case 'study':
      sendProfileUpdate({ heldProp: 'coffee' });
      sendChat('📚 Locking in at the Study Pavilion w/ coffee!');
      break;
    case 'music':
      sendEmote('wave');
      sendChat('🎸 Who wants to jam at the Open-Mic Corner?!');
      break;
    case 'board':
      sendDrawTopic();
      break;
  }
}
