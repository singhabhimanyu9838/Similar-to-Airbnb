(() => {
  'use strict'

  const forms = document.querySelectorAll('.needs-validation')
  Array.from(forms).forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault()
        event.stopPropagation()
      }
      form.classList.add('was-validated')
    }, false)
  })

  const reviewList = document.querySelector('[data-review-list]')
  const reviewCount = document.querySelector('[data-review-count]')
  const reviewFeedback = document.querySelector('[data-review-feedback]')

  function showReviewFeedback(message, isError = false) {
    if (!reviewFeedback) return
    reviewFeedback.textContent = message
    reviewFeedback.classList.toggle('review-feedback--error', isError)
    reviewFeedback.hidden = false
  }

  function updateReviewCount(count) {
    if (reviewCount) reviewCount.textContent = count
  }

  function buildReview(review) {
    const item = document.createElement('article')
    item.className = 'review-item'
    item.dataset.reviewId = review.id

    const author = document.createElement('h3')
    author.textContent = review.author

    const rating = document.createElement('p')
    rating.className = 'starability-result'
    rating.dataset.rating = review.rating
    rating.setAttribute('aria-label', `${review.rating} out of 5 stars`)

    const comment = document.createElement('p')
    comment.textContent = review.comment

    const deleteForm = document.createElement('form')
    deleteForm.action = review.deleteUrl
    deleteForm.method = 'post'
    deleteForm.className = 'review-delete-form'
    deleteForm.dataset.reviewDelete = ''

    const deleteButton = document.createElement('button')
    deleteButton.type = 'submit'
    deleteButton.className = 'secondary-link'
    deleteButton.textContent = 'Delete your review'

    deleteForm.append(deleteButton)
    item.append(author, rating, comment, deleteForm)
    return item
  }

  document.addEventListener('submit', async event => {
    const form = event.target
    const isReviewCreate = form.matches('[data-review-form]')
    const isReviewDelete = form.matches('[data-review-delete]')
    if (!isReviewCreate && !isReviewDelete) return

    event.preventDefault()
    const submitButton = form.querySelector("button[type='submit']")
    if (submitButton) submitButton.disabled = true

    try {
      const body = new URLSearchParams(new FormData(form))
      const response = await fetch(form.action, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        body,
      })
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) {
        throw new Error(response.redirected
          ? 'Your session may have expired. Log in again before continuing.'
          : 'The server returned an unexpected response. Please refresh and try again.')
      }

      const data = await response.json()
      if (!response.ok) {
        showReviewFeedback(data.error || 'Your change could not be saved.', true)
        if (data.loginUrl && reviewFeedback) {
          const loginLink = document.createElement('a')
          loginLink.href = data.loginUrl
          loginLink.textContent = ' Log in'
          reviewFeedback.append(loginLink)
        }
        return
      }

      if (isReviewCreate) {
        reviewList.querySelector('.review-empty')?.remove()
        reviewList.prepend(buildReview(data.review))
        form.reset()
        showReviewFeedback('Your review was added.')
      } else {
        form.closest('.review-item')?.remove()
        if (data.reviewCount === 0) {
          reviewList.querySelector('.review-empty')?.remove()
          const emptyMessage = document.createElement('p')
          emptyMessage.className = 'review-empty'
          emptyMessage.textContent = 'No reviews yet. Be the first to share your experience.'
          reviewList.append(emptyMessage)
        }
        showReviewFeedback('Your review was removed.')
      }

      updateReviewCount(data.reviewCount)
    } catch (error) {
      showReviewFeedback(error.message, true)
    } finally {
      if (submitButton) submitButton.disabled = false
    }
  })
})()