from flask import Flask, request, send_file, jsonify
from flask_cors import CORS
import qrcode
from io import BytesIO

app = Flask(__name__)
CORS(app)  # allow cross-origin requests

@app.route('/generate_qr', methods=['POST'])
def generate_qr():
    data = request.get_json()
    wallet = data.get('wallet')
    number = data.get('number')
    label = data.get('label', '')

    if not wallet or not number:
        return jsonify({'error': 'Missing wallet or number'}), 400

    # Use international phone format (+880) for QR code
    # This format is recognized by bKash, Nagad, Rocket payment apps
    qr_text = f"+880{number}"
    qr = qrcode.QRCode(
        version=1,
        box_size=10,
        border=2
    )
    qr.add_data(qr_text)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="transparent")
    buf = BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)
    return send_file(buf, mimetype='image/png')

if __name__ == "__main__":
    app.run(debug=True)
