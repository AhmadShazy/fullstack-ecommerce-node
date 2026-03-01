// Delete Product (AJAX)
function deleteProduct(productId) {
  if (!confirm('Are you sure you want to delete this product?')) {
    return;
  }
  
  const button = event.target;
  button.disabled = true;
  button.innerHTML = '<span class="loading"></span>';
  
  fetch(`/delete-product/${productId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    }
  })
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      // Remove product card with animation
      const productCard = button.closest('.product-card');
      productCard.style.transition = 'all 0.5s ease';
      productCard.style.opacity = '0';
      productCard.style.transform = 'scale(0.8)';
      
      setTimeout(() => {
        productCard.remove();
        
        // Show success message
        showAlert('Product deleted successfully!', 'success');
      }, 500);
    } else {
      showAlert('Failed to delete product: ' + data.message, 'error');
      button.disabled = false;
      button.textContent = 'Delete';
    }
  })
  .catch(error => {
    console.error('Error:', error);
    showAlert('An error occurred while deleting the product', 'error');
    button.disabled = false;
    button.textContent = 'Delete';
  });
}

// Delete Image (AJAX) - for edit product page
function deleteImage(productId, imageName, imageType) {
  if (!confirm('Are you sure you want to delete this image?')) {
    return;
  }
  
  const button = event.target;
  button.disabled = true;
  button.innerHTML = '<span class="loading"></span>';
  
  fetch('/delete-image', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      productId: productId,
      imageName: imageName,
      imageType: imageType
    })
  })
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      // Remove image preview with animation
      const imageItem = button.closest('.image-preview-item');
      imageItem.style.transition = 'all 0.5s ease';
      imageItem.style.opacity = '0';
      imageItem.style.transform = 'scale(0.8)';
      
      setTimeout(() => {
        imageItem.remove();
        showAlert('Image deleted successfully!', 'success');
      }, 500);
    } else {
      showAlert('Failed to delete image: ' + data.message, 'error');
      button.disabled = false;
      button.textContent = '×';
    }
  })
  .catch(error => {
    console.error('Error:', error);
    showAlert('An error occurred while deleting the image', 'error');
    button.disabled = false;
    button.textContent = '×';
  });
}

// Remove from Cart (AJAX)
function removeFromCart(productId) {
  if (!confirm('Remove this item from cart?')) {
    return;
  }
  
  const button = event.target;
  button.disabled = true;
  button.innerHTML = '<span class="loading"></span>';
  
  fetch(`/remove-from-cart/${productId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    }
  })
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      // Remove cart item with animation
      const cartItem = button.closest('.cart-item');
      cartItem.style.transition = 'all 0.5s ease';
      cartItem.style.opacity = '0';
      cartItem.style.transform = 'translateX(-100%)';
      
      setTimeout(() => {
        cartItem.remove();
        
        // Reload page to update total
        location.reload();
      }, 500);
    } else {
      showAlert('Failed to remove item: ' + data.message, 'error');
      button.disabled = false;
      button.textContent = '×';
    }
  })
  .catch(error => {
    console.error('Error:', error);
    showAlert('An error occurred while removing the item', 'error');
    button.disabled = false;
    button.textContent = '×';
  });
}

// Show Alert Message
function showAlert(message, type) {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.textContent = message;
  alertDiv.style.position = 'fixed';
  alertDiv.style.top = '20px';
  alertDiv.style.right = '20px';
  alertDiv.style.zIndex = '9999';
  alertDiv.style.minWidth = '300px';
  alertDiv.style.animation = 'slideIn 0.5s ease';
  
  document.body.appendChild(alertDiv);
  
  setTimeout(() => {
    alertDiv.style.animation = 'slideOut 0.5s ease';
    setTimeout(() => {
      alertDiv.remove();
    }, 500);
  }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);

// Image preview for file uploads
function previewPrimaryImage(input) {
  const preview = document.getElementById('primary-preview');
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = function(e) {
      preview.innerHTML = `<img src="${e.target.result}" style="max-width: 200px; border-radius: 10px;">`;
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function previewSecondaryImages(input) {
  const preview = document.getElementById('secondary-preview');
  preview.innerHTML = '';
  
  if (input.files) {
    Array.from(input.files).forEach(file => {
      const reader = new FileReader();
      reader.onload = function(e) {
        const img = document.createElement('img');
        img.src = e.target.result;
        img.style.width = '100px';
        img.style.height = '100px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '10px';
        img.style.marginRight = '10px';
        preview.appendChild(img);
      };
      reader.readAsDataURL(file);
    });
  }
}