package io.abomojtabaa.miqas;
import androidx.media3.common.C;
import androidx.media3.common.audio.AudioProcessor;
import androidx.media3.common.audio.BaseAudioProcessor;
import java.nio.ByteBuffer;
@androidx.media3.common.util.UnstableApi
final class VolumeProcessor extends BaseAudioProcessor {
 private final float gain;
 VolumeProcessor(float gain){this.gain=gain;}
 @Override protected AudioProcessor.AudioFormat onConfigure(AudioProcessor.AudioFormat format) throws AudioProcessor.UnhandledAudioFormatException {
  if(format.encoding!=C.ENCODING_PCM_16BIT)throw new AudioProcessor.UnhandledAudioFormatException(format);
  return gain==1f?AudioProcessor.AudioFormat.NOT_SET:format;
 }
 @Override public void queueInput(ByteBuffer input){ByteBuffer out=replaceOutputBuffer(input.remaining());while(input.remaining()>=2)out.putShort((short)Math.round(input.getShort()*gain));out.flip();}
}