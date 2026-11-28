/** What decides whether a chat's header offers its call button. */
export type CallButtonInput = {
  isVoice: boolean;
  channelId: string;
  /** The chat whose call you're in, if any. */
  inCallId: string | undefined;
};

/**
 * The call button stays until you're in this chat's call, whoever else is in
 * it. It used to hide as soon as anyone was in the call, and with the "Join"
 * card removed that left no way into a call already running, or back into one
 * you'd left.
 */
export function showsCallButton({ isVoice, channelId, inCallId }: CallButtonInput): boolean {
  return isVoice && inCallId !== channelId;
}
