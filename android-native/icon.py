from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root=Path('android/app/src/main/res')
for folder,size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    d=root/('mipmap-'+folder); d.mkdir(parents=True,exist_ok=True)
    im=Image.new('RGBA',(432,432),'#4E051A'); draw=ImageDraw.Draw(im)
    draw.ellipse((65,65,367,367),outline='white',width=10)
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',115)
    draw.text((216,216),'MB',font=font,fill='white',anchor='mm')
    for name in ['ic_launcher','ic_launcher_round','ic_launcher_foreground']:
        im.resize((size,size),Image.Resampling.LANCZOS).save(d/(name+'.png'))
# Use the bitmap icons instead of the default adaptive Capacitor artwork.
for p in root.glob('mipmap-anydpi-v26/ic_launcher*.xml'): p.unlink()
