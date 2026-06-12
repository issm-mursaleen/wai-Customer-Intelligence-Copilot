import os
from PIL import Image

def process_logo():
    img_path = "WhatsApp Image 2026-06-11 at 4.32.41 PM.jpeg"
    if not os.path.exists(img_path):
        print(f"Error: {img_path} not found.")
        return

    img = Image.open(img_path)
    rgba = img.convert("RGBA")
    data = list(rgba.getdata())

    new_data = []
    for pixel in data:
        r, g, b, a = pixel
        brightness = (r + g + b) / 3.0
        
        # Background is < 10 brightness
        # Logo content is around 30-39 brightness
        # We want smooth transition between 10 and 30 for anti-aliasing
        if brightness < 10:
            alpha = 0
        elif brightness > 30:
            alpha = 255
        else:
            # Linear interpolation between 10 and 30 to map to 0-255 alpha
            alpha = int((brightness - 10) / (30 - 10) * 255)
            
        # Output color is black (0, 0, 0) with the computed alpha
        new_data.append((0, 0, 0, alpha))

    rgba.putdata(new_data)
    
    # Save the processed image to public/logo.png
    os.makedirs("public", exist_ok=True)
    rgba.save("public/logo.png", "PNG")
    print("Successfully processed and saved transparent logo to public/logo.png")

if __name__ == "__main__":
    process_logo()
