ObjC.import('Foundation');
ObjC.import('CoreImage');
ObjC.import('AppKit');

function run(argv) {
  if (!argv || argv.length < 1 || !argv[0]) {
    throw new Error('Usage: osascript -l JavaScript qr.js <URL>');
  }

  const text = String(argv[0]);
  const scale = 8;
  const quietZone = 4;

  const data = $.NSString.stringWithString(text).dataUsingEncoding($.NSUTF8StringEncoding);
  const qrFilter = $.CIFilter.filterWithName('CIQRCodeGenerator');
  qrFilter.setDefaults;
  qrFilter.setValueForKey(data, 'inputMessage');
  qrFilter.setValueForKey('M', 'inputCorrectionLevel');

  const qrImage = qrFilter.outputImage;
  const extent = qrImage.extent;
  const ox = extent.origin.x;
  const oy = extent.origin.y;
  const qrW = Math.round(extent.size.width);
  const qrH = Math.round(extent.size.height);

  if (qrW <= 0 || qrH <= 0) {
    throw new Error('Failed to generate QR code');
  }

  const outW = (qrW + quietZone * 2) * scale;
  const outH = (qrH + quietZone * 2) * scale;

  const transform = $.NSAffineTransform.transform;
  transform.scaleBy(scale);
  const shift = $.NSAffineTransform.transform;
  shift.translateXByYBy((quietZone - ox) * scale, (quietZone - oy) * scale);
  transform.appendTransform(shift);

  const scaleFilter = $.CIFilter.filterWithName('CIAffineTransform');
  scaleFilter.setDefaults;
  scaleFilter.setValueForKey(qrImage.imageBySamplingNearest, 'inputImage');
  scaleFilter.setValueForKey(transform, 'inputTransform');

  const scaledQR = scaleFilter.outputImage;
  const bounds = $.NSMakeRect(0, 0, outW, outH);
  const white = $.CIColor.colorWithRedGreenBlueAlpha(1, 1, 1, 1);
  const bg = $.CIImage.imageWithColor(white).imageByCroppingToRect(bounds);
  const finalImage = scaledQR.imageByCompositingOverImage(bg).imageByCroppingToRect(bounds);

  const rep = $.NSBitmapImageRep.alloc.initWithCIImage(finalImage);
  const pngData = rep.representationUsingTypeProperties(
    $.NSBitmapImageFileTypePNG,
    $.NSDictionary.dictionary
  );
  const b64 = ObjC.unwrap(pngData.base64EncodedStringWithOptions(0));

  if (!b64) {
    throw new Error('Failed to encode PNG');
  }

  return b64;
}
