const User = require('../models/user-model')
const HttpError = require('../error/http-error')
const { generateToken } = require('../middleware/authentication')
const jwt = require('jsonwebtoken')
const { checkIfEmail, placeHolderAvatar } = require('../helper/utils')
const { sendEmail } = require('../../config/mailTransporter')

const TokenAge = 30 * 24 * 60 * 60 * 1000

exports.signup = async (req, res, next) => {
	try {
		let { username, name, email, password } = req.body
		email = email.toLowerCase()

		const [EmailInUse, UsernameInUse] = await Promise.all([
			User.findOne({ email }),
			User.findOne({
				username: { $regex: new RegExp('^' + username + '$', 'i') },
			}),
		])

		if (UsernameInUse) {
			const error = new HttpError('Username already taken', 422)
			return next(error)
		}

		if (EmailInUse) {
			const error = new HttpError('Email already in use', 422)
			return next(error)
		}

		const newUserObj = {
			username,
			avatar: {
				image: placeHolderAvatar(),
			},
			banner: {
				image:
					'https://res.cloudinary.com/cloudinary-v3/image/upload/v1675240154/Assets/tree_vdmy50.jpg',
			},
			name,
			email,
			password,
		}

		const user = new User(newUserObj)

		await user.save()

		const user_ = {
			_id: user._id,
			name: user.name,
			username: user.username,
			avatar: user.avatar,
			banner: user.banner,
			bio: user.bio,
			email: user.email,
		}
		delete user_.avatar.imageId
		delete user_.banner.imageId

		const token = await generateToken(
			{
				userId: user._id,
			},
			process.env.JWT_SECRET,
			TokenAge.toString() + 'ms'
		)

		res
			.status(201)
			.cookie('jwt', token, {
				secure: process.env.ENV === 'production', // Only use secure in production
				httpOnly: true,
				sameSite: process.env.ENV === 'production' ? 'none' : 'lax', // Use 'none' in production, 'lax' in development
				maxAge: TokenAge,
			})
			.json({
				msg: 'Registered successfully',
				user: user_,
				exp: new Date().getTime() + TokenAge,
				ok: true,
			})
	} catch (err) {
		console.error(err)
		const error = new HttpError()
		return next(error)
	}
}

exports.login = async (req, res, next) => {
	try {
		const { username_or_email, password } = req.body

		const isEmail = checkIfEmail(username_or_email)

		let user
		if (isEmail) {
			user = await User.findOne({
				email: username_or_email.toLowerCase(),
			}).select('password _id name username avatar banner bio email')
		} else {
			user = await User.findOne({
				username: { $regex: new RegExp('^' + username_or_email + '$', 'i') },
			}).select('password _id name username avatar banner bio email')
		}

		if (!user) {
			const error = new HttpError('Invalid credentials', 401)
			return next(error)
		}

		const samePassword = await user.comparePassword(password)
		if (!samePassword) {
			const error = new HttpError('Invalid credentials', 401)
			return next(error)
		}

		const token = await generateToken(
			{
				userId: user._id,
			},
			process.env.JWT_SECRET,
			TokenAge.toString() + 'ms'
		)

		user.password = undefined
		user.avatar.imageId = undefined
		user.banner.imageId = undefined

		res
			.status(200)
			.cookie('jwt', token, {
				secure: process.env.ENV === 'production', // Only use secure in production
				httpOnly: true,
				sameSite: process.env.ENV === 'production' ? 'none' : 'lax', // Use 'none' in production, 'lax' in development
				maxAge: TokenAge,
			})
			.json({
				msg: 'Logged in successfully',
				user,
				exp: new Date().getTime() + TokenAge,
				ok: true,
			})
	} catch (err) {
		console.error(err)
		const error = new HttpError()
		return next(error)
	}
}

exports.logout = async (req, res, next) => {
	try {
		res.clearCookie('jwt')
		res.status(200).json({ message: 'Logged out successfully' })
	} catch (err) {
		const error = new HttpError()
		return next(error)
	}
}

exports.renewToken = async (req, res, next) => {
	try {
		const { userId } = req.tokenPayload
		const { usrId } = req.params

		if (userId !== usrId) {
			const error = new HttpError()
			return next(error)
		}

		const user = await User.findById(userId)

		if (!user) {
			const error = new HttpError('User not found!', 404)
			return next(error)
		}

		const token = await generateToken(
			{
				userId: user._id,
			},
			process.env.JWT_SECRET,
			TokenAge.toString() + 'ms'
		)

		res
			.status(200)
			.cookie('jwt', token, {
				secure: process.env.ENV === 'production', // Only use secure in production
				httpOnly: true,
				sameSite: process.env.ENV === 'production' ? 'none' : 'lax', // Use 'none' in production, 'lax' in development
				maxAge: TokenAge,
			})
			.json({
				msg: 'Token renewed successfully',
				exp: new Date().getTime() + TokenAge,
				ok: true,
			})
	} catch (err) {
		console.error(err)
		const error = new HttpError()
		return next(error)
	}
}

exports.changePassword = async (req, res, next) => {
	try {
		const { userId } = req.tokenPayload

		if (userId === process.env.DEMO_USER_ID) {
			const error = new HttpError(`Action is not allowed!`, 500)
			return next(error)
		}

		const { old_password, new_password } = req.body
		const user = await User.findById(userId).select('+password')

		if (!user) {
			const error = new HttpError('User not found!', 404)
			return next(error)
		}

		const samePassword = await user.comparePassword(old_password)
		if (!samePassword) {
			const error = new HttpError('Incorrect old password', 401)
			return next(error)
		}

		user.password = new_password

		await user.save()

		res.json({
			message: 'Changed password successfully',
			ok: true,
		})
	} catch (err) {
		console.error(err)
		const error = new HttpError()
		return next(error)
	}
}

let alreadyUsedToken = []

function removeUsedToken() {
	alreadyUsedToken = alreadyUsedToken.filter(token => !isTokenExpired(token))
}

function isTokenExpired(token) {
	const decodedToken = jwt.decode(token, { complete: true })
	const expirationTime = decodedToken?.payload?.exp
	if (!expirationTime) return true
	const currentTime = Date.now() / 1000 // convert to seconds
	return currentTime > expirationTime
}

/**
 * Validates a password-reset JWT and ensures it has not already been consumed.
 */
function verifyResetToken(token) {
	if (!token) {
		throw new HttpError('Token is required!', 401)
	}

	if (alreadyUsedToken.includes(token)) {
		throw new HttpError('Link already used!', 400)
	}

	return jwt.verify(token, process.env.JWT_SECRET)
}

/**
 * Maps JWT and reset-token failures to explicit HTTP errors before forwarding to Express.
 */
function handleResetTokenError(err, next) {
	if (err instanceof HttpError) {
		return next(err)
	}
	if (err instanceof jwt.TokenExpiredError) {
		return next(new HttpError('Link expired!', 401))
	}
	if (err instanceof jwt.JsonWebTokenError) {
		return next(new HttpError('Invalid token!', 401))
	}
	console.error(err)
	return next(new HttpError())
}

exports.forgotPassword = async (req, res, next) => {
	try {
		removeUsedToken()
		const email = req.body.email.trim().toLowerCase()

		const user = await User.findOne({ email })

		if (!user) {
			const error = new HttpError('Email not found in our record!', 404)
			return next(error)
		}

		const origin = (process.env.ALLOWED_ORIGIN || '').replace(/\/+$/, '')
		if (!origin) {
			throw new Error('ALLOWED_ORIGIN is not configured')
		}

		const token = await generateToken(
			{
				userId: user._id,
			},
			process.env.JWT_SECRET,
			'10m'
		)

		const url = `${origin}/reset-password?token=${token}`

		const info = await sendEmail({
			to: email,
			subject: 'Safar Password Reset Link',
			text: `Click the following link to reset your password.\nNote: Link is valid for 10 minutes.\n\n${url}`,
			html: `<p>Click the following link to reset your password.</p><p><strong>Note:</strong> Link is valid for 10 minutes.</p><p><a href="${url}">${url}</a></p>`,
		})

		console.log('Email sent:', info?.messageId || 'ok')
		return res.json({ message: 'Email sent!', ok: true })
	} catch (err) {
		console.error(err)
		const error = new HttpError()
		return next(error)
	}
}

exports.verifyTokenForResetPass = async (req, res, next) => {
	try {
		removeUsedToken()
		verifyResetToken(req.params.token)

		res.json({
			message: 'Verified successfully!',
			ok: true,
		})
	} catch (err) {
		return handleResetTokenError(err, next)
	}
}

exports.resetPassword = async (req, res, next) => {
	try {
		removeUsedToken()
		const { token } = req.params
		const { new_password } = req.body

		const { userId } = verifyResetToken(token)

		const foundUser = await User.findById(userId).select('+password')

		if (!foundUser) {
			const error = new HttpError('User not found!', 404)
			return next(error)
		}

		foundUser.password = new_password

		await foundUser.save()

		alreadyUsedToken.push(token)

		res.json({
			message: 'Password changed successfully!',
			ok: true,
		})
	} catch (err) {
		return handleResetTokenError(err, next)
	}
}
