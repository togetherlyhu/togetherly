import {
	S3Client,
	ListObjectsV2Command,
	DeleteObjectsCommand,
	ListMultipartUploadsCommand,
	AbortMultipartUploadCommand
} from '@aws-sdk/client-s3';

const required = (name) => {
	const value = process.env[name];
	if (!value || value.trim() === '') {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
};

const r2 = new S3Client({
	endpoint: required('R2_ENDPOINT'),
	region: process.env.R2_REGION?.trim() || 'auto',
	credentials: {
		accessKeyId: required('R2_ACCESS_KEY_ID'),
		secretAccessKey: required('R2_SECRET_ACCESS_KEY')
	},
	forcePathStyle: true
});

const BUCKET = required('R2_BUCKET');

async function listAllObjects() {
	const all = [];
	let token;
	do {
		const result = await r2.send(
			new ListObjectsV2Command({ Bucket: BUCKET, ContinuationToken: token ?? undefined })
		);
		for (const obj of result.Contents ?? []) {
			all.push({ Key: obj.Key });
		}
		token = result.IsTruncated ? result.NextContinuationToken : undefined;
	} while (token);
	return all;
}

async function listMultipartUploads() {
	const all = [];
	let token;
	do {
		const result = await r2.send(
			new ListMultipartUploadsCommand({ Bucket: BUCKET, KeyMarker: token ?? undefined })
		);
		for (const u of result.Uploads ?? []) {
			all.push({ Key: u.Key, UploadId: u.UploadId });
		}
		token = result.IsTruncated ? result.NextKeyMarker : undefined;
	} while (token);
	return all;
}

async function deleteObjects(objects) {
	for (let i = 0; i < objects.length; i += 1000) {
		const batch = objects.slice(i, i + 1000);
		await r2.send(
			new DeleteObjectsCommand({
				Bucket: BUCKET,
				Delete: {
					Objects: batch.map((o) => ({ Key: o.Key }))
				}
			})
		);
	}
}

async function abortUploads(uploads) {
	for (const u of uploads) {
		await r2.send(
			new AbortMultipartUploadCommand({
				Bucket: BUCKET,
				Key: u.Key,
				UploadId: u.UploadId
			})
		);
	}
}

async function main() {
	const objects = await listAllObjects();
	const multipart = await listMultipartUploads();
	const count = objects.length + multipart.length;

	if (count === 0) {
		console.log(`Bucket "${BUCKET}" is already empty.`);
		return;
	}

	console.log(
		`Will permanently delete ${objects.length} object(s) and abort ${multipart.length} multipart upload(s) from "${BUCKET}".`
	);

	if (!process.argv.includes('--yes')) {
		console.log('Type "DELETE" to confirm:');
		process.stdin.resume();
		const answer = await new Promise((resolve) => {
			process.stdin.once('data', (data) => resolve(data.toString().trim()));
		});
		if (answer !== 'DELETE') {
			console.log('Aborted.');
			return;
		}
	}

	await deleteObjects(objects);
	await abortUploads(multipart);
	console.log(`Done. Deleted ${objects.length} object(s) and aborted ${multipart.length} upload(s).`);
}

main().catch((err) => {
	console.error(`Failed: ${err.message}`);
	process.exit(1);
});
```

Delete old wipe-s3.mjs.<|end|><|start|>start_tool_calls_section<|message|>xml<|message|><rfl:parameter name="command">
cd C:\code\togetherly; del scripts/wipe-s3.mjs