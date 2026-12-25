let canvas = null;
let ctx = null;
let imageData = null;
const charCounter = document.getElementById("charCounter");
const messageTA = document.getElementById("message");

function hideElement(id){
  document.getElementById(id).style.display = "none";
}

function showElement(id){
  document.getElementById(id).style.display = "inline-flex";
}

function updateCharCounter(){
  charCounter.innerText = messageTA.value.length + " / " + (imageData.data.length * 3 / 4 - 1);
}

messageTA.oninput = function(){
  updateCharCounter()
}

function getBitAt(i, n){
  return (i >> n) & 1;
}

//saves image objects globally
function decode(img){
  console.log("Your image has a width of " + img.width + " and a height of " + img.height);

  canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  let message = "";
  let j=0; //bits array index
  let byte = 0;
  let zerosInSequence = 0;
  let thereIsMoreData = true;
  for(let n=0; n<8 && thereIsMoreData; n++){
    for(let i=0; i<data.length && thereIsMoreData; i++){
      if(i % 4 != 3){
        const b = getBitAt(data[i], n);
        //if first 8 bits are not all zeros, there is no message here
        if(j < 8 && b){
          thereIsMoreData = false;
          break;
        //if a zero byte is encountered, end reading message
        }else if(j >= 8 && !b && ++zerosInSequence >= 8){
          thereIsMoreData = false;
          break;
        //reset zeros counter
        }else if(b){
          zerosInSequence = 0;
        }
        //push new bit into current byte
        byte = (byte << 1) | b;
        j++;
        //when a byte is fully read
        if(j % 8 == 0){
          if(j > 8){
            message += String.fromCharCode(byte);
          }
          byte = 0;
          zerosInSequence = 0;
        }
      }
    }
  }
  
  hideElement("fileBtn");
  showElement("encodeBtn");

  messageTA.disabled = false;
  messageTA.value = message;
  updateCharCounter()
}

function displayCapacity(img){
  for(let i=1; i<=8; i++){
    const cap = parseInt(img.width * img.height * 3 * i / 8) - 1;
    console.log("If you modify " + i + " bit(s) of each pixel's RGB channels you can encode up to " + cap + " characters.");
  } 
}

// returns integer i with n-th bit set to b
// where 0 <= i <= 255, 0 <= n <= 7
// and n=0 is the LSB
function setBitAt(i, n, b){
  if(b) return i | (1 << n);
  else return i & ~(1 << n);
}

function encode(){
  const message = document.getElementById('message').value;
  
  //keep only message characters in IsoLatin1
  let cleanMessage = "";
  let chRemoved = 0;
  //start the bits array with 8 zeros
  let bits = [0, 0, 0, 0, 0, 0, 0, 0];
  const bytes = [];
  let i;
  for(i=0; i<message.length; i++){
    const ch = message[i];
    const c = ch.charCodeAt(0);
    //if character is in permitted range
    //if((c >= 32 && c <= 126) || (c >= 241 && c <= 255)){
    if(c >= 0 && c <= 255){
      //add character to clean string
      cleanMessage += ch;
      //add character as 8 bits to bits array starting with MSB
      for(let n=7; n>=0; n--){
        bits.push((c >> n) & 1);
      }
      bytes.push(c);
    }else{
      chRemoved++;
    }
  }
  //end the bits array with 8 zeros
  bits = bits.concat([0, 0, 0, 0, 0, 0, 0, 0]);
  
  //display cleaned message
  document.getElementById('message').value = cleanMessage;
  
  //modify image data
  const data = imageData.data;
  let j=0, n;
  for(n=0; n<8 && j<bits.length; n++){ //change n-th bit of each RGB byte starting with LSB
    for(i=0; i<data.length && j<bits.length; i++){ //traverse RGB bytes
      if(i % 4 != 3){
        data[i] = setBitAt(data[i], n, bits[j]);
        j++;
      }
    }
  }
  
  //display modified image data in second <img>
  ctx.putImageData(imageData, 0, 0);
  document.getElementById('modified').src = canvas.toDataURL('image/png');
  
  messageTA.disabled = true;
  hideElement("encodeBtn");
  showElement("saveBtn");
  
  
  let alertMessage = "Result:";
  
  if(chRemoved){
    if(chRemoved == 1) alertMessage += "\n\n1 character was removed because it was not an ISO Latin1 character.";
    else alertMessage += "\n\n" + chRemoved + " characters were removed because they were not ISO Latin1 characters.";
  }
  
  const maxCapacity = data.length * 3 / 4 - 1;
  if(cleanMessage.length > maxCapacity) alertMessage += "\n\nYour" + (chRemoved ? " cleaned " : " ") + "message had " + cleanMessage.length + " characters. But the image only had the capacity to encode the first " + maxCapacity + " characters. The last " + (cleanMessage.length - maxCapacity) + " characters were not encoded.";
  else alertMessage += "\n\nAll " + cleanMessage.length + " characters from your" + (chRemoved ? " cleaned " : " ") + "message were encoded in the image.";
  
  alert(alertMessage);
}

document.getElementById('fileInput').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  console.log("You opened " + file.name);

  const img = new Image();
  img.onload = () => {
    decode(img);
    displayCapacity(img);
    //load image content and display in first <img>
    document.getElementById('original').src = URL.createObjectURL(file);
  };
  //load image content and save in Image object
  img.src = URL.createObjectURL(file);
};

document.getElementById('encodeBtn').onclick = () => {
  encode();
}

document.getElementById('saveBtn').onclick = () => {
  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modified.png';
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
  
  hideElement("saveBtn");
};

document.getElementById("reloadBtn").onclick = () => {
    location.href = location.href;
}
